package com.medipos.backend.controller;

import com.medipos.backend.dto.*;
import com.medipos.backend.model.OrderStatus;
import com.medipos.backend.service.DeliveryService;
import com.medipos.backend.service.QuickMedOrderService;
import com.medipos.backend.security.TenantContext;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/pharmacy")
public class PharmacyOrderController {

    private final QuickMedOrderService orderService;
    private final DeliveryService deliveryService;
    private final TenantContext tenantContext;

    public PharmacyOrderController(
            QuickMedOrderService orderService,
            DeliveryService deliveryService,
            TenantContext tenantContext) {
        this.orderService = orderService;
        this.deliveryService = deliveryService;
        this.tenantContext = tenantContext;
    }

    @GetMapping("/orders")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','PHARMACIST','CASHIER')")
    public ResponseEntity<ApiResponse<PageResponse<CustomerOrderResponse>>> listOrders(
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {
        return ResponseEntity.ok(ApiResponse.ok("Pharmacy online orders fetched",
                orderService.listPharmacyOrders(status, page, size)));
    }

    @GetMapping("/orders/{id}/timeline")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','PHARMACIST','CASHIER')")
    public ResponseEntity<ApiResponse<java.util.List<OrderStatusHistoryResponse>>> getOrderTimeline(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Order timeline fetched",
                orderService.getPharmacyOrderTimeline(id)));
    }

    @PatchMapping("/orders/{id}/status")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','PHARMACIST')")
    public ResponseEntity<ApiResponse<CustomerOrderResponse>> updateOrderStatus(
            @PathVariable Long id,
            @Valid @RequestBody OrderStatusUpdateRequest req) {
        return ResponseEntity.ok(ApiResponse.ok("Order status updated",
                orderService.updateOrderStatus(id, req)));
    }

    @GetMapping("/prescriptions")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','PHARMACIST')")
    public ResponseEntity<ApiResponse<PageResponse<PrescriptionResponse>>> listPrescriptions(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {
        return ResponseEntity.ok(ApiResponse.ok("Pharmacy prescriptions fetched",
                orderService.listPharmacyPrescriptions(page, size)));
    }

    @PatchMapping("/prescriptions/{id}/verify")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','PHARMACIST')")
    public ResponseEntity<ApiResponse<PrescriptionResponse>> verifyPrescription(
            @PathVariable Long id,
            @Valid @RequestBody PrescriptionVerifyRequest req) {
        return ResponseEntity.ok(ApiResponse.ok("Prescription verification updated",
                orderService.verifyPrescription(id, req)));
    }

    @GetMapping("/delivery-partners")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','PHARMACIST')")
    public ResponseEntity<ApiResponse<List<DeliveryPartnerResponse>>> listDeliveryPartners() {
        Long pharmacyId = tenantContext.resolvePharmacyId(null);
        return ResponseEntity.ok(ApiResponse.ok("Delivery partners fetched",
                deliveryService.listEligiblePartnersForPharmacy(pharmacyId)));
    }

    @PostMapping("/orders/{id}/assign-delivery")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','PHARMACIST')")
    public ResponseEntity<ApiResponse<DeliveryAssignmentResponse>> assignDeliveryPartner(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Long> body) {
        Long partnerId = body != null ? body.get("partnerId") : null;
        return ResponseEntity.ok(ApiResponse.ok("Delivery partner assigned",
                deliveryService.assignOrder(id, partnerId)));
    }
}
