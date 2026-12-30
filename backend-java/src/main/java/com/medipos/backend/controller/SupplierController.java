package com.medipos.backend.controller;

import com.medipos.backend.dto.ApiResponse;
import com.medipos.backend.dto.SupplierRequest;
import com.medipos.backend.exception.ResourceNotFoundException;
import com.medipos.backend.model.Pharmacy;
import com.medipos.backend.model.Supplier;
import com.medipos.backend.repository.PharmacyRepository;
import com.medipos.backend.repository.SupplierRepository;
import com.medipos.backend.security.TenantContext;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/suppliers")
public class SupplierController {

    private final SupplierRepository supplierRepository;
    private final PharmacyRepository pharmacyRepository;
    private final TenantContext tenantContext;

    public SupplierController(
            SupplierRepository supplierRepository,
            PharmacyRepository pharmacyRepository,
            TenantContext tenantContext) {
        this.supplierRepository = supplierRepository;
        this.pharmacyRepository = pharmacyRepository;
        this.tenantContext = tenantContext;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Supplier>>> getAllSuppliers() {
        Long pharmacyId = tenantContext.isSuperAdmin()
                ? tenantContext.getCurrentPharmacyId()
                : tenantContext.resolvePharmacyId(null);
        List<Supplier> list = pharmacyId != null
                ? supplierRepository.findByPharmacyId(pharmacyId)
                : supplierRepository.findAll();
        return ResponseEntity.ok(ApiResponse.ok("Suppliers fetched successfully", list));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Supplier>> getSupplierById(@PathVariable Long id) {
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with id: " + id));
        if (supplier.getPharmacy() != null) {
            tenantContext.assertPharmacyAccess(supplier.getPharmacy().getId());
        }
        return ResponseEntity.ok(ApiResponse.ok("Supplier fetched successfully", supplier));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','PURCHASE_MANAGER','INVENTORY_MANAGER')")
    public ResponseEntity<ApiResponse<Supplier>> createSupplier(@Valid @RequestBody SupplierRequest req) {
        Long pharmacyId = tenantContext.resolvePharmacyId(null);
        Pharmacy pharmacy = pharmacyId != null
                ? pharmacyRepository.findById(pharmacyId)
                    .orElseThrow(() -> new ResourceNotFoundException("Pharmacy not found with id: " + pharmacyId))
                : pharmacyRepository.findAll().stream().findFirst().orElse(null);

        Supplier supplier = new Supplier();
        supplier.setPharmacy(pharmacy);
        applyRequest(req, supplier);
        supplier.setTotalOrders(0);
        Supplier saved = supplierRepository.save(supplier);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Supplier added successfully", saved));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','PURCHASE_MANAGER','INVENTORY_MANAGER')")
    public ResponseEntity<ApiResponse<Supplier>> updateSupplier(
            @PathVariable Long id,
            @Valid @RequestBody SupplierRequest req) {
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with id: " + id));
        if (supplier.getPharmacy() != null) {
            tenantContext.assertPharmacyAccess(supplier.getPharmacy().getId());
        }
        applyRequest(req, supplier);
        Supplier saved = supplierRepository.save(supplier);
        return ResponseEntity.ok(ApiResponse.ok("Supplier updated successfully", saved));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','PURCHASE_MANAGER')")
    public ResponseEntity<ApiResponse<Void>> deleteSupplier(@PathVariable Long id) {
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with id: " + id));
        if (supplier.getPharmacy() != null) {
            tenantContext.assertPharmacyAccess(supplier.getPharmacy().getId());
        }
        supplierRepository.delete(supplier);
        return ResponseEntity.ok(ApiResponse.ok("Supplier deleted successfully", null));
    }

    private void applyRequest(SupplierRequest req, Supplier supplier) {
        supplier.setName(req.getName().trim());
        supplier.setContactPerson(req.getContactPerson().trim());
        supplier.setPhone(req.getPhone().trim());
        supplier.setEmail(req.getEmail() != null ? req.getEmail().trim() : null);
        supplier.setCity(req.getCity() != null ? req.getCity().trim() : null);
        supplier.setGstin(req.getGstin().trim().toUpperCase());
        supplier.setDrugLicense(req.getDrugLicense().trim().toUpperCase());
        supplier.setPaymentTerms(req.getPaymentTerms() != null ? req.getPaymentTerms().trim() : "Net 30 Days");
        supplier.setRating(req.getRating() != null ? req.getRating() : 4.5);
        supplier.setStatus(req.getStatus() != null && !req.getStatus().isBlank() ? req.getStatus() : "Active");
    }
}
