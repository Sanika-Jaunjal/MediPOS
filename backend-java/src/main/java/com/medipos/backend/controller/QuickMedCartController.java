package com.medipos.backend.controller;

import com.medipos.backend.dto.ApiResponse;
import com.medipos.backend.dto.CartItemRequest;
import com.medipos.backend.dto.CartItemUpdateRequest;
import com.medipos.backend.dto.CartResponse;
import com.medipos.backend.security.TenantContext;
import com.medipos.backend.service.QuickMedOrderService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/quickmed/cart")
public class QuickMedCartController {

    private final QuickMedOrderService orderService;
    private final TenantContext tenantContext;

    public QuickMedCartController(QuickMedOrderService orderService, TenantContext tenantContext) {
        this.orderService = orderService;
        this.tenantContext = tenantContext;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<CartResponse>> getCart() {
        return ResponseEntity.ok(ApiResponse.ok("Cart fetched",
                orderService.getCart(tenantContext.requireCustomerId())));
    }

    @PostMapping("/items")
    public ResponseEntity<ApiResponse<CartResponse>> addToCart(@Valid @RequestBody CartItemRequest req) {
        return ResponseEntity.ok(ApiResponse.ok("Item added to cart",
                orderService.addToCart(tenantContext.requireCustomerId(), req)));
    }

    @PutMapping("/items/{itemId}")
    public ResponseEntity<ApiResponse<CartResponse>> updateItem(
            @PathVariable Long itemId,
            @Valid @RequestBody CartItemUpdateRequest req) {
        return ResponseEntity.ok(ApiResponse.ok("Cart item updated",
                orderService.updateCartItem(tenantContext.requireCustomerId(), itemId, req.getQuantity())));
    }

    @DeleteMapping("/items/{itemId}")
    public ResponseEntity<ApiResponse<CartResponse>> removeItem(@PathVariable Long itemId) {
        return ResponseEntity.ok(ApiResponse.ok("Item removed from cart",
                orderService.removeCartItem(tenantContext.requireCustomerId(), itemId)));
    }

    @DeleteMapping
    public ResponseEntity<ApiResponse<CartResponse>> clearCart() {
        return ResponseEntity.ok(ApiResponse.ok("Cart cleared",
                orderService.clearCart(tenantContext.requireCustomerId())));
    }
}
