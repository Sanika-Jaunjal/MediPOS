package com.medipos.backend.service;

import com.medipos.backend.model.CustomerNotification;
import com.medipos.backend.model.CustomerOrder;
import com.medipos.backend.repository.CustomerNotificationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Persists customer notifications and pushes real-time WebSocket updates
 * for order status transitions and active delivery partner coordinates.
 */
@Service
public class OrderEventPublisher {

    private static final Logger log = LoggerFactory.getLogger(OrderEventPublisher.class);

    private final CustomerNotificationRepository notificationRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public OrderEventPublisher(
            CustomerNotificationRepository notificationRepository,
            @Autowired(required = false) SimpMessagingTemplate messagingTemplate) {
        this.notificationRepository = notificationRepository;
        this.messagingTemplate = messagingTemplate;
    }

    public void notifyOrderStatus(CustomerOrder order, String title, String message) {
        if (order == null || order.getCustomer() == null) return;

        CustomerNotification n = new CustomerNotification();
        n.setCustomerId(order.getCustomer().getId());
        n.setOrderId(order.getId());
        n.setOrderNumber(order.getOrderNumber());
        n.setTitle(title);
        n.setMessage(message);
        n.setEventType("ORDER_STATUS");
        CustomerNotification saved = notificationRepository.save(n);

        if (messagingTemplate != null) {
            try {
                Map<String, Object> event = new LinkedHashMap<>();
                event.put("type", "ORDER_STATUS");
                event.put("orderId", order.getId());
                event.put("orderNumber", order.getOrderNumber());
                event.put("status", order.getStatus().name());
                event.put("title", title);
                event.put("message", message);
                event.put("timestamp", Instant.now().toString());

                messagingTemplate.convertAndSend("/topic/orders/" + order.getId(), event);
                messagingTemplate.convertAndSend("/topic/customers/" + order.getCustomer().getId() + "/notifications", saved);
                if (order.getPharmacy() != null) {
                    messagingTemplate.convertAndSend("/topic/pharmacy/" + order.getPharmacy().getId() + "/orders", event);
                }
            } catch (Exception ex) {
                log.debug("WebSocket broadcast skipped: {}", ex.getMessage());
            }
        }
    }

    public void broadcastPartnerLocation(Long orderId, Double lat, Double lng, Integer etaMinutes, Double roadDistanceKm) {
        if (messagingTemplate == null || orderId == null || lat == null || lng == null) return;
        try {
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("type", "PARTNER_LOCATION");
            payload.put("orderId", orderId);
            payload.put("latitude", lat);
            payload.put("longitude", lng);
            payload.put("estimatedDeliveryMinutes", etaMinutes);
            payload.put("roadDistanceKm", roadDistanceKm);
            payload.put("timestamp", Instant.now().toString());
            messagingTemplate.convertAndSend("/topic/orders/" + orderId, payload);
        } catch (Exception ex) {
            log.debug("WebSocket location broadcast skipped: {}", ex.getMessage());
        }
    }
}
