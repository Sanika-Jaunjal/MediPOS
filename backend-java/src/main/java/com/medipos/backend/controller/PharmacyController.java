package com.medipos.backend.controller;

import com.medipos.backend.dto.*;
import com.medipos.backend.service.PharmacyService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/pharmacies")
public class PharmacyController {

    private final PharmacyService pharmacyService;

    public PharmacyController(PharmacyService pharmacyService) {
        this.pharmacyService = pharmacyService;
    }

    @PostMapping("/register")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<PharmacyResponse>> registerPharmacy(
            @Valid @RequestBody PharmacyRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Pharmacy registered successfully", pharmacyService.registerPharmacy(request)));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<PharmacyResponse>>> listPharmacies() {
        return ResponseEntity.ok(ApiResponse.ok("Pharmacies fetched", pharmacyService.listPharmacies()));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<PharmacyResponse>> getMyPharmacy() {
        return ResponseEntity.ok(ApiResponse.ok("Pharmacy profile fetched", pharmacyService.getMyPharmacy()));
    }

    @PutMapping("/me")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN')")
    public ResponseEntity<ApiResponse<PharmacyResponse>> updateMyPharmacy(
            @Valid @RequestBody PharmacyUpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Pharmacy profile updated", pharmacyService.updateMyPharmacy(request)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<PharmacyResponse>> getPharmacyById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Pharmacy fetched", pharmacyService.getPharmacyById(id)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN')")
    public ResponseEntity<ApiResponse<PharmacyResponse>> updatePharmacy(
            @PathVariable Long id,
            @Valid @RequestBody PharmacyUpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Pharmacy updated", pharmacyService.updatePharmacy(id, request)));
    }

    @PatchMapping("/{id}/activate")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<PharmacyResponse>> activatePharmacy(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Pharmacy activated", pharmacyService.setActive(id, true)));
    }

    @PatchMapping("/{id}/deactivate")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<PharmacyResponse>> deactivatePharmacy(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Pharmacy deactivated", pharmacyService.setActive(id, false)));
    }

    @PatchMapping("/{id}/availability")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN')")
    public ResponseEntity<ApiResponse<PharmacyResponse>> updateAvailability(
            @PathVariable Long id,
            @Valid @RequestBody PharmacyAvailabilityRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Pharmacy online availability updated",
                pharmacyService.updateAvailability(id, Boolean.TRUE.equals(request.getOnlineAvailable()))));
    }

    @PatchMapping("/{id}/license-status")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<PharmacyResponse>> updateLicenseStatus(
            @PathVariable Long id,
            @Valid @RequestBody PharmacyLicenseStatusRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Pharmacy license status updated",
                pharmacyService.updateLicenseStatus(id, request.getStatus(), request.getNotes())));
    }
}
