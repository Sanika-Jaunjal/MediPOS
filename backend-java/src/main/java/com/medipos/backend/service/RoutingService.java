package com.medipos.backend.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

/**
 * Calculates geographical distance (Haversine) and realistic road distance / ETA
 * via OSRM routing API with automatic graceful fallback to road-factor estimation.
 */
@Service
public class RoutingService {

    private static final Logger log = LoggerFactory.getLogger(RoutingService.class);
    public static final double MAX_ELIGIBILITY_RADIUS_KM = 6.0;
    private static final double ROAD_FACTOR = 1.32;
    private static final double AVG_CITY_SPEED_KMH = 22.0;
    private static final int PACKING_BUFFER_MINUTES = 12;

    private final boolean osrmEnabled;
    private final String osrmBaseUrl;
    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;

    public record RouteEstimate(
            double haversineDistanceKm,
            double roadDistanceKm,
            int estimatedDeliveryMinutes,
            String source // OSRM_ROAD | HAVERSINE_ESTIMATED
    ) {}

    public RoutingService(
            @Value("${app.routing.osrm.enabled:true}") boolean osrmEnabled,
            @Value("${app.routing.osrm.base-url:https://router.project-osrm.org}") String osrmBaseUrl,
            ObjectMapper objectMapper) {
        this.osrmEnabled = osrmEnabled;
        this.osrmBaseUrl = osrmBaseUrl.replaceAll("/+$", "");
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofMillis(1800))
                .build();
    }

    public static double haversineKm(double lat1, double lon1, double lat2, double lon2) {
        double r = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return round2(r * c);
    }

    public RouteEstimate estimateRoute(Double fromLat, Double fromLng, Double toLat, Double toLng) {
        if (fromLat == null || fromLng == null || toLat == null || toLng == null) {
            return null;
        }
        double haversine = haversineKm(fromLat, fromLng, toLat, toLng);

        if (osrmEnabled && haversine <= 25.0) {
            try {
                // OSRM expects lon,lat ordering
                String url = String.format(
                        "%s/route/v1/driving/%s,%s;%s,%s?overview=false",
                        osrmBaseUrl, fromLng, fromLat, toLng, toLat
                );
                HttpRequest req = HttpRequest.newBuilder()
                        .uri(URI.create(url))
                        .timeout(Duration.ofMillis(2000))
                        .GET()
                        .build();
                HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
                if (resp.statusCode() == 200) {
                    JsonNode root = objectMapper.readTree(resp.body());
                    JsonNode routes = root.path("routes");
                    if (routes.isArray() && !routes.isEmpty()) {
                        double meters = routes.get(0).path("distance").asDouble(-1);
                        double seconds = routes.get(0).path("duration").asDouble(-1);
                        if (meters >= 0 && seconds >= 0) {
                            double roadKm = round2(meters / 1000.0);
                            int etaMin = Math.max(15, (int) Math.ceil(seconds / 60.0) + PACKING_BUFFER_MINUTES);
                            return new RouteEstimate(haversine, roadKm, etaMin, "OSRM_ROAD");
                        }
                    }
                }
            } catch (Exception ex) {
                log.debug("OSRM routing unavailable, falling back to road-factor estimate: {}", ex.getMessage());
            }
        }

        double estRoadKm = round2(haversine * ROAD_FACTOR);
        int estMinutes = Math.max(15, (int) Math.ceil((estRoadKm / AVG_CITY_SPEED_KMH) * 60.0) + PACKING_BUFFER_MINUTES);
        return new RouteEstimate(haversine, estRoadKm, estMinutes, "HAVERSINE_ESTIMATED");
    }

    private static double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
