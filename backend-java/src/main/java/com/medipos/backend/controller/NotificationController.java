package com.medipos.backend.controller;

import com.medipos.backend.dto.ApiResponse;
import com.medipos.backend.dto.PageResponse;
import com.medipos.backend.exception.ResourceNotFoundException;
import com.medipos.backend.model.CustomerNotification;
import com.medipos.backend.repository.CustomerNotificationRepository;
import com.medipos.backend.security.TenantContext;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/quickmed/notifications")
public class NotificationController {

    private final CustomerNotificationRepository notificationRepository;
    private final TenantContext tenantContext;

    public NotificationController(
            CustomerNotificationRepository notificationRepository,
            TenantContext tenantContext) {
        this.notificationRepository = notificationRepository;
        this.tenantContext = tenantContext;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<CustomerNotification>>> listMyNotifications(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Long customerId = tenantContext.requireCustomerId();
        Page<CustomerNotification> res = notificationRepository.findByCustomerIdOrderByCreatedAtDesc(
                customerId, PageRequest.of(Math.max(0, page), Math.min(50, Math.max(1, size))));
        return ResponseEntity.ok(ApiResponse.ok("Notifications fetched", PageResponse.fromPage(res)));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<ApiResponse<Map<String, Long>>> unreadCount() {
        Long customerId = tenantContext.requireCustomerId();
        return ResponseEntity.ok(ApiResponse.ok("Unread count",
                Map.of("count", notificationRepository.countByCustomerIdAndReadFalse(customerId))));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<ApiResponse<CustomerNotification>> markRead(@PathVariable Long id) {
        Long customerId = tenantContext.requireCustomerId();
        CustomerNotification n = notificationRepository.findByIdAndCustomerId(id, customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        n.setRead(true);
        return ResponseEntity.ok(ApiResponse.ok("Notification marked read", notificationRepository.save(n)));
    }
}
