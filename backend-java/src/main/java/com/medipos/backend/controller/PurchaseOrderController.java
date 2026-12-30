package com.medipos.backend.controller;

import com.medipos.backend.dto.ApiResponse;
import com.medipos.backend.dto.PurchaseOrderRequest;
import com.medipos.backend.dto.PurchaseOrderResponse;
import com.medipos.backend.exception.ResourceNotFoundException;
import com.medipos.backend.model.Pharmacy;
import com.medipos.backend.model.PurchaseOrder;
import com.medipos.backend.model.Supplier;
import com.medipos.backend.repository.PharmacyRepository;
import com.medipos.backend.repository.PurchaseOrderRepository;
import com.medipos.backend.repository.SupplierRepository;
import com.medipos.backend.security.TenantContext;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/purchase-orders")
public class PurchaseOrderController {

    private final PurchaseOrderRepository purchaseOrderRepository;
    private final SupplierRepository supplierRepository;
    private final PharmacyRepository pharmacyRepository;
    private final TenantContext tenantContext;

    public PurchaseOrderController(
            PurchaseOrderRepository purchaseOrderRepository,
            SupplierRepository supplierRepository,
            PharmacyRepository pharmacyRepository,
            TenantContext tenantContext) {
        this.purchaseOrderRepository = purchaseOrderRepository;
        this.supplierRepository = supplierRepository;
        this.pharmacyRepository = pharmacyRepository;
        this.tenantContext = tenantContext;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<PurchaseOrderResponse>>> getAllPurchaseOrders() {
        Long pharmacyId = tenantContext.isSuperAdmin()
                ? tenantContext.getCurrentPharmacyId()
                : tenantContext.resolvePharmacyId(null);
        List<PurchaseOrder> raw = pharmacyId != null
                ? purchaseOrderRepository.findByPharmacyIdOrderByCreatedAtDesc(pharmacyId)
                : purchaseOrderRepository.findAllByOrderByCreatedAtDesc();
        List<PurchaseOrderResponse> list = raw.stream().map(this::toResponse).toList();
        return ResponseEntity.ok(ApiResponse.ok("Purchase orders fetched successfully", list));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','PURCHASE_MANAGER','INVENTORY_MANAGER')")
    @Transactional
    public ResponseEntity<ApiResponse<PurchaseOrderResponse>> createPurchaseOrder(
            @Valid @RequestBody PurchaseOrderRequest req) {
        Long pharmacyId = tenantContext.resolvePharmacyId(null);
        Supplier supplier = supplierRepository.findById(req.getSupplierId())
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with id: " + req.getSupplierId()));
        if (supplier.getPharmacy() != null) {
            tenantContext.assertPharmacyAccess(supplier.getPharmacy().getId());
        }

        Pharmacy pharmacy = supplier.getPharmacy() != null
                ? supplier.getPharmacy()
                : (pharmacyId != null ? pharmacyRepository.findById(pharmacyId).orElse(null) : null);

        PurchaseOrder po = new PurchaseOrder();
        po.setPharmacy(pharmacy);
        long nextNum = 401 + (pharmacy != null ? purchaseOrderRepository.countByPharmacyId(pharmacy.getId()) : purchaseOrderRepository.count());
        po.setPoNumber("PO-" + LocalDate.now().getYear() + "-" + nextNum);
        po.setSupplier(supplier);
        po.setDate(LocalDate.now());
        po.setExpectedDate(req.getExpectedDate() != null ? req.getExpectedDate() : LocalDate.now().plusDays(3));
        po.setItemsSummary(req.getItemsSummary().trim());
        po.setTotalAmount(req.getTotalAmount());
        po.setStatus(req.getStatus() != null && !req.getStatus().isBlank() ? req.getStatus() : "Ordered");

        PurchaseOrder saved = purchaseOrderRepository.save(po);

        supplier.setTotalOrders((supplier.getTotalOrders() != null ? supplier.getTotalOrders() : 0) + 1);
        supplierRepository.save(supplier);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Purchase order created successfully", toResponse(saved)));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','PURCHASE_MANAGER','INVENTORY_MANAGER')")
    public ResponseEntity<ApiResponse<PurchaseOrderResponse>> updateStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        PurchaseOrder po = purchaseOrderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase order not found with id: " + id));
        if (po.getPharmacy() != null) {
            tenantContext.assertPharmacyAccess(po.getPharmacy().getId());
        }
        String status = body.getOrDefault("status", "").trim();
        if (status.isEmpty()) {
            throw new IllegalArgumentException("Status is required");
        }
        po.setStatus(status);
        PurchaseOrder saved = purchaseOrderRepository.save(po);
        return ResponseEntity.ok(ApiResponse.ok("Purchase order status updated", toResponse(saved)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','PURCHASE_MANAGER')")
    public ResponseEntity<ApiResponse<Void>> deletePurchaseOrder(@PathVariable Long id) {
        PurchaseOrder po = purchaseOrderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase order not found with id: " + id));
        if (po.getPharmacy() != null) {
            tenantContext.assertPharmacyAccess(po.getPharmacy().getId());
        }
        purchaseOrderRepository.delete(po);
        return ResponseEntity.ok(ApiResponse.ok("Purchase order deleted successfully", null));
    }

    private PurchaseOrderResponse toResponse(PurchaseOrder po) {
        PurchaseOrderResponse res = new PurchaseOrderResponse();
        res.setId(po.getId());
        res.setPoNumber(po.getPoNumber());
        if (po.getSupplier() != null) {
            res.setSupplierId(po.getSupplier().getId());
            res.setSupplierName(po.getSupplier().getName());
        }
        res.setDate(po.getDate());
        res.setExpectedDate(po.getExpectedDate());
        res.setItemsSummary(po.getItemsSummary());
        res.setTotalAmount(po.getTotalAmount());
        res.setStatus(po.getStatus());
        return res;
    }
}
