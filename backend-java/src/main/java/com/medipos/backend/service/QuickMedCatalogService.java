package com.medipos.backend.service;

import com.medipos.backend.dto.CustomerMedicineResponse;
import com.medipos.backend.dto.MedicineDiscoveryResponse;
import com.medipos.backend.dto.PageResponse;
import com.medipos.backend.dto.PharmacyResponse;
import com.medipos.backend.exception.ResourceNotFoundException;
import com.medipos.backend.model.Batch;
import com.medipos.backend.model.Category;
import com.medipos.backend.model.LicenseVerificationStatus;
import com.medipos.backend.model.Medicine;
import com.medipos.backend.model.Pharmacy;
import com.medipos.backend.repository.BatchRepository;
import com.medipos.backend.repository.CategoryRepository;
import com.medipos.backend.repository.MedicineRepository;
import com.medipos.backend.repository.PharmacyRepository;
import com.medipos.backend.repository.StockReservationRepository;
import com.medipos.backend.service.impl.PharmacyServiceImpl;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class QuickMedCatalogService {

    public static final double MAX_RADIUS_KM = RoutingService.MAX_ELIGIBILITY_RADIUS_KM;

    private final PharmacyRepository pharmacyRepository;
    private final MedicineRepository medicineRepository;
    private final BatchRepository batchRepository;
    private final StockReservationRepository reservationRepository;
    private final CategoryRepository categoryRepository;
    private final RoutingService routingService;

    public QuickMedCatalogService(
            PharmacyRepository pharmacyRepository,
            MedicineRepository medicineRepository,
            BatchRepository batchRepository,
            StockReservationRepository reservationRepository,
            CategoryRepository categoryRepository,
            RoutingService routingService) {
        this.pharmacyRepository = pharmacyRepository;
        this.medicineRepository = medicineRepository;
        this.batchRepository = batchRepository;
        this.reservationRepository = reservationRepository;
        this.categoryRepository = categoryRepository;
        this.routingService = routingService;
    }

    @Transactional(readOnly = true)
    public PageResponse<PharmacyResponse> findNearbyPharmacies(
            Double lat, Double lng, Double radiusKm, String query, String city, int page, int size) {
        double effectiveRadius = (lat != null && lng != null)
                ? Math.min(MAX_RADIUS_KM, radiusKm != null && radiusKm > 0 ? radiusKm : MAX_RADIUS_KM)
                : Double.MAX_VALUE;
        String q = query != null ? query.trim().toLowerCase() : "";
        String cityFilter = city != null ? city.trim().toLowerCase() : "";

        List<PharmacyResponse> matches = pharmacyRepository
                .findByActiveTrueAndOnlineAvailableTrueAndLicenseVerificationStatus(LicenseVerificationStatus.VERIFIED)
                .stream()
                .filter(p -> q.isEmpty()
                        || p.getName().toLowerCase().contains(q)
                        || p.getAddress().toLowerCase().contains(q)
                        || (p.getCity() != null && p.getCity().toLowerCase().contains(q)))
                .filter(p -> cityFilter.isEmpty()
                        || (p.getCity() != null && p.getCity().toLowerCase().contains(cityFilter)))
                .map(p -> toPublicPharmacyResponse(p, lat, lng))
                .filter(r -> {
                    if (lat == null || lng == null) return true;
                    return r.getDistanceKm() != null && r.getDistanceKm() <= effectiveRadius;
                })
                .sorted(Comparator.comparing(
                        PharmacyResponse::getRoadDistanceKm,
                        Comparator.nullsLast(Double::compareTo)
                ).thenComparing(PharmacyResponse::getName))
                .toList();

        return PageResponse.paginateList(matches, page, size);
    }

    @Transactional(readOnly = true)
    public PharmacyResponse getPublicPharmacy(Long pharmacyId, Double lat, Double lng) {
        Pharmacy p = pharmacyRepository.findById(pharmacyId)
                .filter(Pharmacy::isDiscoverableOnline)
                .orElseThrow(() -> new ResourceNotFoundException("Pharmacy is unavailable or not found: " + pharmacyId));
        return toPublicPharmacyResponse(p, lat, lng);
    }

    @Transactional(readOnly = true)
    public PageResponse<CustomerMedicineResponse> searchMedicines(
            String query, String category, String schedule, Long pharmacyId,
            Boolean inStockOnly, Double lat, Double lng, Double radiusKm, int page, int size) {
        return searchMedicinesAdvanced(
                query, category, schedule, pharmacyId,
                inStockOnly, 1, null, null, null,
                "smart", lat, lng, radiusKm, page, size
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<CustomerMedicineResponse> searchMedicinesAdvanced(
            String query, String category, String schedule, Long pharmacyId,
            Boolean inStockOnly, Integer requestedQty, Double maxDistanceKm,
            BigDecimal maxPrice, Integer maxDeliveryMinutes, String sortBy,
            Double lat, Double lng, Double radiusKm, int page, int size) {

        int minQty = requestedQty != null && requestedQty > 0 ? requestedQty : 1;
        boolean requireStock = Boolean.TRUE.equals(inStockOnly) || (requestedQty != null && requestedQty > 1);
        double effectiveRadius = (lat != null && lng != null && pharmacyId == null)
                ? Math.min(MAX_RADIUS_KM, maxDistanceKm != null && maxDistanceKm > 0
                        ? maxDistanceKm
                        : (radiusKm != null && radiusKm > 0 ? radiusKm : MAX_RADIUS_KM))
                : Double.MAX_VALUE;

        List<Medicine> meds = medicineRepository.findPublicMedicines(pharmacyId, query, category, schedule);

        List<CustomerMedicineResponse> filtered = meds.stream()
                .map(m -> toCustomerMedicineResponse(m, lat, lng))
                .filter(dto -> !requireStock || dto.getAvailableStock() >= minQty)
                .filter(dto -> maxPrice == null || (dto.getMrp() != null && dto.getMrp().compareTo(maxPrice) <= 0))
                .filter(dto -> maxDeliveryMinutes == null
                        || dto.getEstimatedDeliveryMinutes() == null
                        || dto.getEstimatedDeliveryMinutes() <= maxDeliveryMinutes)
                .filter(dto -> {
                    if (lat == null || lng == null || pharmacyId != null) return true;
                    return dto.getDistanceKm() != null && dto.getDistanceKm() <= effectiveRadius;
                })
                .sorted(buildComparator(sortBy))
                .toList();

        return PageResponse.paginateList(filtered, page, size);
    }

    @Transactional(readOnly = true)
    public MedicineDiscoveryResponse discoverMedicines(
            String query, String category, String schedule, Long pharmacyId,
            Boolean inStockOnly, Integer requestedQty, Double maxDistanceKm,
            BigDecimal maxPrice, Integer maxDeliveryMinutes, String sortBy,
            Double lat, Double lng, int page, int size) {

        int minQty = requestedQty != null && requestedQty > 0 ? requestedQty : 1;
        PageResponse<CustomerMedicineResponse> primary = searchMedicinesAdvanced(
                query, category, schedule, pharmacyId,
                inStockOnly, minQty, maxDistanceKm, maxPrice, maxDeliveryMinutes,
                sortBy, lat, lng, MAX_RADIUS_KM, page, size
        );

        MedicineDiscoveryResponse resp = new MedicineDiscoveryResponse();
        resp.setResults(primary);
        resp.setMaxRadiusKm(MAX_RADIUS_KM);
        resp.setRequestedQty(minQty);

        if (primary.getTotalElements() > 0) {
            resp.setAlternatives(List.of());
            resp.setMessage(primary.getTotalElements() + " listing(s) found within " + MAX_RADIUS_KM + " km.");
            return resp;
        }

        // No exact in-radius sufficient-stock match: find alternatives (outside 6km or same generic composition)
        List<CustomerMedicineResponse> allPublic = medicineRepository.findPublicMedicines(null, null, null, null)
                .stream()
                .map(m -> toCustomerMedicineResponse(m, lat, lng))
                .filter(dto -> dto.getAvailableStock() > 0)
                .toList();

        String q = query != null ? query.trim().toLowerCase() : "";
        Set<String> targetGenerics = q.isEmpty() ? Set.of() : allPublic.stream()
                .filter(d -> d.getName().toLowerCase().contains(q) || d.getGenericName().toLowerCase().contains(q))
                .map(d -> d.getGenericName().toLowerCase())
                .collect(Collectors.toSet());

        List<CustomerMedicineResponse> alternatives = allPublic.stream()
                .filter(dto -> {
                    boolean matchesQuery = !q.isEmpty() && (
                            dto.getName().toLowerCase().contains(q)
                                    || dto.getGenericName().toLowerCase().contains(q)
                    );
                    boolean matchesGeneric = !targetGenerics.isEmpty()
                            && targetGenerics.contains(dto.getGenericName().toLowerCase());
                    return matchesQuery || matchesGeneric;
                })
                .sorted(Comparator.comparing(
                        (CustomerMedicineResponse d) -> Boolean.TRUE.equals(d.getWithinDeliveryRadius()) ? 0 : 1)
                        .thenComparing(d -> d.getAvailableStock() >= minQty ? 0 : 1)
                        .thenComparing(CustomerMedicineResponse::getDistanceKm, Comparator.nullsLast(Double::compareTo)))
                .limit(6)
                .toList();

        resp.setAlternatives(alternatives);
        if (alternatives.isEmpty()) {
            resp.setMessage("No verified online pharmacy within " + MAX_RADIUS_KM + " km currently has '"
                    + (query != null ? query : "this medicine") + "' in stock for quantity " + minQty + ".");
        } else {
            resp.setMessage("Exact match unavailable within " + MAX_RADIUS_KM
                    + " km for quantity " + minQty + ". Showing nearby / equivalent alternatives.");
        }
        return resp;
    }

    @Transactional(readOnly = true)
    public CustomerMedicineResponse getPharmacyMedicineDetails(
            Long pharmacyId, Long medicineId, Double lat, Double lng) {
        Medicine med = medicineRepository.findById(medicineId)
                .orElseThrow(() -> new ResourceNotFoundException("Medicine not found: " + medicineId));
        if (med.getPharmacy() == null || !med.getPharmacy().getId().equals(pharmacyId)
                || !med.getPharmacy().isDiscoverableOnline()) {
            throw new ResourceNotFoundException("Medicine not available at the requested pharmacy");
        }
        return toCustomerMedicineResponse(med, lat, lng);
    }

    @Transactional(readOnly = true)
    public List<String> listCategories() {
        return categoryRepository.findAll().stream()
                .map(Category::getName)
                .sorted(String::compareToIgnoreCase)
                .toList();
    }

    public int computeAvailableOnlineStock(Medicine med) {
        LocalDate today = LocalDate.now();
        List<Batch> batches = batchRepository.findByMedicineIdOrderByExpiryDateAsc(med.getId());
        int sellable;
        if (!batches.isEmpty()) {
            sellable = batches.stream()
                    .filter(b -> b.getQuantity() != null && b.getQuantity() > 0
                            && b.getExpiryDate() != null && !b.getExpiryDate().isBefore(today))
                    .mapToInt(Batch::getQuantity)
                    .sum();
        } else {
            if (med.getExpiryDate() != null && med.getExpiryDate().isBefore(today)) {
                sellable = 0;
            } else {
                sellable = med.getStock() != null ? med.getStock() : 0;
            }
        }
        int reserved = reservationRepository.sumActiveReservedByMedicineId(med.getId());
        return Math.max(0, sellable - reserved);
    }

    public static boolean requiresPrescription(String schedule) {
        if (schedule == null) return false;
        String s = schedule.trim().toUpperCase();
        return !s.equals("OTC") && !s.equals("GENERAL") && !s.isEmpty();
    }

    public PharmacyResponse toPublicPharmacyResponse(Pharmacy p, Double lat, Double lng) {
        RoutingService.RouteEstimate est = routingService.estimateRoute(lat, lng, p.getLatitude(), p.getLongitude());
        PharmacyResponse res = PharmacyServiceImpl.toResponse(p, est != null ? est.haversineDistanceKm() : null);
        if (est != null) {
            res.setRoadDistanceKm(est.roadDistanceKm());
            res.setEstimatedDeliveryMinutes(est.estimatedDeliveryMinutes());
            res.setDistanceSource(est.source());
            res.setWithinDeliveryRadius(est.haversineDistanceKm() <= MAX_RADIUS_KM);
        } else {
            res.setWithinDeliveryRadius(null);
        }
        return res;
    }

    public CustomerMedicineResponse toCustomerMedicineResponse(Medicine m, Double lat, Double lng) {
        int available = computeAvailableOnlineStock(m);
        LocalDate today = LocalDate.now();

        LocalDate nearestExpiry = batchRepository.findByMedicineIdOrderByExpiryDateAsc(m.getId()).stream()
                .filter(b -> b.getQuantity() != null && b.getQuantity() > 0
                        && b.getExpiryDate() != null && !b.getExpiryDate().isBefore(today))
                .map(Batch::getExpiryDate)
                .findFirst()
                .orElse(m.getExpiryDate());

        CustomerMedicineResponse dto = new CustomerMedicineResponse();
        dto.setId(m.getId());
        dto.setName(m.getName());
        dto.setGenericName(m.getGenericName());
        dto.setCategory(m.getCategory() != null ? m.getCategory().getName() : "General");
        dto.setManufacturer(m.getManufacturer() != null ? m.getManufacturer().getName() : "—");
        dto.setSchedule(m.getSchedule());
        dto.setRequiresPrescription(requiresPrescription(m.getSchedule()));
        dto.setPackSize(m.getPackSize());
        dto.setHsnCode(m.getHsnCode());
        dto.setMrp(m.getMrp());
        dto.setGstRate(m.getGstRate());
        dto.setAvailableStock(available);
        dto.setAvailabilityStatus(available <= 0 ? "OUT_OF_STOCK"
                : (available <= (m.getReorderLevel() != null ? m.getReorderLevel() : 10) ? "LOW_STOCK" : "IN_STOCK"));
        dto.setNearestExpiryDate(nearestExpiry);

        if (m.getPharmacy() != null) {
            Pharmacy p = m.getPharmacy();
            dto.setPharmacyId(p.getId());
            dto.setPharmacyCode(p.getPharmacyCode());
            dto.setPharmacyName(p.getName());
            dto.setPharmacyAddress(p.getAddress());
            dto.setPharmacyCity(p.getCity());
            dto.setPharmacyPhone(p.getPhone());
            dto.setOpeningHours(p.getOpeningHours());
            dto.setPharmacyOnline(p.isDiscoverableOnline());

            RoutingService.RouteEstimate est = routingService.estimateRoute(lat, lng, p.getLatitude(), p.getLongitude());
            if (est != null) {
                dto.setDistanceKm(est.haversineDistanceKm());
                dto.setRoadDistanceKm(est.roadDistanceKm());
                dto.setEstimatedDeliveryMinutes(est.estimatedDeliveryMinutes());
                dto.setDistanceSource(est.source());
                dto.setWithinDeliveryRadius(est.haversineDistanceKm() <= MAX_RADIUS_KM);
            }
        }

        // Smart score: higher is better (availability > lower distance > faster ETA > fair price)
        double score = available > 0 ? 100.0 : 0.0;
        if (dto.getDistanceKm() != null) score -= dto.getDistanceKm() * 5.0;
        if (dto.getEstimatedDeliveryMinutes() != null) score -= dto.getEstimatedDeliveryMinutes() * 0.4;
        dto.setSmartScore(Math.round(score * 100.0) / 100.0);
        return dto;
    }

    private Comparator<CustomerMedicineResponse> buildComparator(String sortBy) {
        String key = sortBy != null ? sortBy.trim().toLowerCase() : "smart";
        return switch (key) {
            case "distance" -> Comparator.comparing(
                    CustomerMedicineResponse::getRoadDistanceKm,
                    Comparator.nullsLast(Double::compareTo))
                    .thenComparing(CustomerMedicineResponse::getName);
            case "price" -> Comparator.comparing(
                    CustomerMedicineResponse::getMrp,
                    Comparator.nullsLast(BigDecimal::compareTo))
                    .thenComparing(CustomerMedicineResponse::getDistanceKm, Comparator.nullsLast(Double::compareTo));
            case "eta" -> Comparator.comparing(
                    CustomerMedicineResponse::getEstimatedDeliveryMinutes,
                    Comparator.nullsLast(Integer::compareTo))
                    .thenComparing(CustomerMedicineResponse::getDistanceKm, Comparator.nullsLast(Double::compareTo));
            default -> Comparator.comparing(
                    (CustomerMedicineResponse d) -> d.getAvailableStock() > 0 ? 0 : 1)
                    .thenComparing(CustomerMedicineResponse::getSmartScore, Comparator.nullsLast(Comparator.reverseOrder()))
                    .thenComparing(CustomerMedicineResponse::getMrp, Comparator.nullsLast(BigDecimal::compareTo))
                    .thenComparing(CustomerMedicineResponse::getName);
        };
    }

    public static Double computeDistance(Double lat1, Double lon1, Double lat2, Double lon2) {
        if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) {
            return null;
        }
        return RoutingService.haversineKm(lat1, lon1, lat2, lon2);
    }
}
