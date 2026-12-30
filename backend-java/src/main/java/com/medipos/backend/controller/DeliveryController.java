package com.medipos.backend.controller;

import com.medipos.backend.dto.*;
import com.medipos.backend.security.TenantContext;
import com.medipos.backend.service.DeliveryService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/delivery")
public class DeliveryController {

    private final DeliveryService deliveryService;
    private final TenantContext tenantContext;

    public DeliveryController(DeliveryService deliveryService, TenantContext tenantContext) {
        this.deliveryService = deliveryService;
        this.tenantContext = tenantContext;
    }

    @PostMapping("/auth/register")
    public ResponseEntity<ApiResponse<DeliveryPartnerResponse>> register(
            @Valid @RequestBody DeliveryPartnerRegisterRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Delivery partner registered", deliveryService.register(req)));
    }

    @PostMapping("/auth/login")
    public ResponseEntity<ApiResponse<DeliveryPartnerResponse>> login(
            @Valid @RequestBody CustomerLoginRequest req) {
        return ResponseEntity.ok(ApiResponse.ok("Login successful",
                deliveryService.login(req.getEmail(), req.getPassword())));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<DeliveryPartnerResponse>> getMe() {
        return ResponseEntity.ok(ApiResponse.ok("Profile fetched",
                deliveryService.getProfile(tenantContext.requireDeliveryPartnerId())));
    }

    @PatchMapping("/availability")
    public ResponseEntity<ApiResponse<DeliveryPartnerResponse>> setAvailability(
            @RequestBody Map<String, Boolean> body) {
        boolean online = Boolean.TRUE.equals(body.get("onlineAvailable"));
        return ResponseEntity.ok(ApiResponse.ok("Availability updated",
                deliveryService.setAvailability(tenantContext.requireDeliveryPartnerId(), online)));
    }

    @PostMapping("/location")
    public ResponseEntity<ApiResponse<DeliveryPartnerResponse>> updateLocation(
            @Valid @RequestBody LocationUpdateRequest req) {
        return ResponseEntity.ok(ApiResponse.ok("Location updated",
                deliveryService.updateLocation(tenantContext.requireDeliveryPartnerId(), req)));
    }

    @GetMapping("/assignments")
    public ResponseEntity<ApiResponse<List<DeliveryAssignmentResponse>>> listActiveAssignments() {
        return ResponseEntity.ok(ApiResponse.ok("Active assignments fetched",
                deliveryService.listMyActiveAssignments(tenantContext.requireDeliveryPartnerId())));
    }

    @GetMapping("/history")
    public ResponseEntity<ApiResponse<PageResponse<DeliveryAssignmentResponse>>> listHistory(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {
        return ResponseEntity.ok(ApiResponse.ok("Delivery history fetched",
                deliveryService.listMyHistory(tenantContext.requireDeliveryPartnerId(), page, size)));
    }

    @PostMapping("/assignments/{id}/accept")
    public ResponseEntity<ApiResponse<DeliveryAssignmentResponse>> accept(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Assignment accepted",
                deliveryService.acceptAssignment(tenantContext.requireDeliveryPartnerId(), id)));
    }

    @PostMapping("/assignments/{id}/reject")
    public ResponseEntity<ApiResponse<DeliveryAssignmentResponse>> reject(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> body) {
        String reason = body != null ? body.get("reason") : null;
        return ResponseEntity.ok(ApiResponse.ok("Assignment rejected",
                deliveryService.rejectAssignment(tenantContext.requireDeliveryPartnerId(), id, reason)));
    }

    @PostMapping("/assignments/{id}/pickup")
    public ResponseEntity<ApiResponse<DeliveryAssignmentResponse>> pickup(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Order marked picked up",
                deliveryService.markPickedUp(tenantContext.requireDeliveryPartnerId(), id)));
    }

    @PostMapping("/assignments/{id}/out-for-delivery")
    public ResponseEntity<ApiResponse<DeliveryAssignmentResponse>> outForDelivery(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Order marked out for delivery",
                deliveryService.markOutForDelivery(tenantContext.requireDeliveryPartnerId(), id)));
    }

    @PostMapping("/assignments/{id}/deliver")
    public ResponseEntity<ApiResponse<DeliveryAssignmentResponse>> deliverWithOtp(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        String otp = body != null ? body.get("otp") : null;
        return ResponseEntity.ok(ApiResponse.ok("Delivery confirmed via OTP",
                deliveryService.confirmDeliveryWithOtp(tenantContext.requireDeliveryPartnerId(), id, otp)));
    }

    @PostMapping("/assignments/{id}/fail")
    public ResponseEntity<ApiResponse<DeliveryAssignmentResponse>> failDelivery(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> body) {
        String reason = body != null ? body.get("reason") : null;
        return ResponseEntity.ok(ApiResponse.ok("Delivery failure recorded",
                deliveryService.markDeliveryFailed(tenantContext.requireDeliveryPartnerId(), id, reason)));
    }
}
