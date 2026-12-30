package com.medipos.backend.controller;

import com.medipos.backend.dto.*;
import com.medipos.backend.security.TenantContext;
import com.medipos.backend.service.DeliveryService;
import com.medipos.backend.service.QuickMedOrderService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/quickmed/orders")
public class QuickMedOrderController {

    private final QuickMedOrderService orderService;
    private final DeliveryService deliveryService;
    private final TenantContext tenantContext;

    public QuickMedOrderController(
            QuickMedOrderService orderService,
            DeliveryService deliveryService,
            TenantContext tenantContext) {
        this.orderService = orderService;
        this.deliveryService = deliveryService;
        this.tenantContext = tenantContext;
    }

    @PostMapping("/payment/initiate")
    public ResponseEntity<ApiResponse<PaymentInitiateResponse>> initiatePayment(
            @RequestBody(required = false) Map<String, String> body) {
        String mode = body != null ? body.get("paymentMode") : "UPI";
        return ResponseEntity.ok(ApiResponse.ok("Payment order initiated",
                orderService.initiatePayment(tenantContext.requireCustomerId(), mode)));
    }

    @PostMapping("/payment/verify")
    public ResponseEntity<ApiResponse<Map<String, Object>>> verifyPayment(
            @Valid @RequestBody PaymentVerifyRequest req) {
        return ResponseEntity.ok(ApiResponse.ok("Payment verification processed",
                orderService.verifyPayment(tenantContext.requireCustomerId(), req)));
    }

    @PostMapping("/checkout")
    public ResponseEntity<ApiResponse<CustomerOrderResponse>> checkout(
            @Valid @RequestBody CheckoutRequest req) {
        CustomerOrderResponse order = orderService.checkout(tenantContext.requireCustomerId(), req);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Order placed successfully", order));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<CustomerOrderResponse>>> listMyOrders(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.ok("Orders fetched",
                orderService.listCustomerOrders(tenantContext.requireCustomerId(), page, size)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<CustomerOrderResponse>> getOrder(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Order fetched",
                orderService.getCustomerOrder(tenantContext.requireCustomerId(), id)));
    }

    @GetMapping("/{id}/timeline")
    public ResponseEntity<ApiResponse<List<OrderStatusHistoryResponse>>> getTimeline(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Order timeline fetched",
                orderService.getOrderTimeline(tenantContext.requireCustomerId(), id)));
    }

    @GetMapping("/{id}/tracking")
    public ResponseEntity<ApiResponse<LiveTrackingResponse>> getLiveTracking(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Live tracking fetched",
                deliveryService.getCustomerLiveTracking(tenantContext.requireCustomerId(), id)));
    }

    @GetMapping("/track/{orderNumber}")
    public ResponseEntity<ApiResponse<CustomerOrderResponse>> trackOrder(@PathVariable String orderNumber) {
        return ResponseEntity.ok(ApiResponse.ok("Order tracking details",
                orderService.trackOrder(orderNumber)));
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<CustomerOrderResponse>> cancelOrder(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> body) {
        String reason = body != null ? body.get("reason") : null;
        return ResponseEntity.ok(ApiResponse.ok("Order cancelled",
                orderService.cancelCustomerOrder(tenantContext.requireCustomerId(), id, reason)));
    }
}
