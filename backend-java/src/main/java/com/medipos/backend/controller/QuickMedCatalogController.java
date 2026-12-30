package com.medipos.backend.controller;

import com.medipos.backend.dto.ApiResponse;
import com.medipos.backend.dto.CustomerMedicineResponse;
import com.medipos.backend.dto.MedicineDiscoveryResponse;
import com.medipos.backend.dto.PageResponse;
import com.medipos.backend.dto.PharmacyResponse;
import com.medipos.backend.service.QuickMedCatalogService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/v1/quickmed")
public class QuickMedCatalogController {

    private final QuickMedCatalogService catalogService;

    public QuickMedCatalogController(QuickMedCatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping("/pharmacies")
    public ResponseEntity<ApiResponse<PageResponse<PharmacyResponse>>> listNearbyPharmacies(
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lng,
            @RequestParam(defaultValue = "6") Double radiusKm,
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String city,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        return ResponseEntity.ok(ApiResponse.ok("Nearby pharmacies fetched (max 6 km eligibility radius)",
                catalogService.findNearbyPharmacies(lat, lng, radiusKm, query, city, page, size)));
    }

    @GetMapping("/pharmacies/{pharmacyId}")
    public ResponseEntity<ApiResponse<PharmacyResponse>> getPharmacy(
            @PathVariable Long pharmacyId,
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lng) {
        return ResponseEntity.ok(ApiResponse.ok("Pharmacy details fetched",
                catalogService.getPublicPharmacy(pharmacyId, lat, lng)));
    }

    @GetMapping("/pharmacies/{pharmacyId}/medicines")
    public ResponseEntity<ApiResponse<PageResponse<CustomerMedicineResponse>>> listPharmacyMedicines(
            @PathVariable Long pharmacyId,
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String schedule,
            @RequestParam(defaultValue = "false") Boolean inStockOnly,
            @RequestParam(defaultValue = "1") Integer requestedQty,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(defaultValue = "smart") String sortBy,
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lng,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        return ResponseEntity.ok(ApiResponse.ok("Pharmacy medicines fetched",
                catalogService.searchMedicinesAdvanced(
                        query, category, schedule, pharmacyId,
                        inStockOnly, requestedQty, null, maxPrice, null,
                        sortBy, lat, lng, null, page, size)));
    }

    @GetMapping("/pharmacies/{pharmacyId}/medicines/{medicineId}")
    public ResponseEntity<ApiResponse<CustomerMedicineResponse>> getPharmacyMedicineDetails(
            @PathVariable Long pharmacyId,
            @PathVariable Long medicineId,
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lng) {
        return ResponseEntity.ok(ApiResponse.ok("Medicine details fetched",
                catalogService.getPharmacyMedicineDetails(pharmacyId, medicineId, lat, lng)));
    }

    @GetMapping("/medicines/search")
    public ResponseEntity<ApiResponse<PageResponse<CustomerMedicineResponse>>> searchMedicines(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String schedule,
            @RequestParam(required = false) Long pharmacyId,
            @RequestParam(defaultValue = "false") Boolean inStockOnly,
            @RequestParam(defaultValue = "1") Integer requestedQty,
            @RequestParam(required = false) Double maxDistanceKm,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Integer maxDeliveryMinutes,
            @RequestParam(defaultValue = "smart") String sortBy,
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lng,
            @RequestParam(defaultValue = "6") Double radiusKm,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        return ResponseEntity.ok(ApiResponse.ok("Medicines search completed",
                catalogService.searchMedicinesAdvanced(
                        query, category, schedule, pharmacyId,
                        inStockOnly, requestedQty, maxDistanceKm, maxPrice, maxDeliveryMinutes,
                        sortBy, lat, lng, radiusKm, page, size)));
    }

    @GetMapping("/medicines/discover")
    public ResponseEntity<ApiResponse<MedicineDiscoveryResponse>> discoverMedicines(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String schedule,
            @RequestParam(required = false) Long pharmacyId,
            @RequestParam(defaultValue = "true") Boolean inStockOnly,
            @RequestParam(defaultValue = "1") Integer requestedQty,
            @RequestParam(required = false) Double maxDistanceKm,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Integer maxDeliveryMinutes,
            @RequestParam(defaultValue = "smart") String sortBy,
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lng,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        return ResponseEntity.ok(ApiResponse.ok("Smart discovery completed",
                catalogService.discoverMedicines(
                        query, category, schedule, pharmacyId,
                        inStockOnly, requestedQty, maxDistanceKm, maxPrice, maxDeliveryMinutes,
                        sortBy, lat, lng, page, size)));
    }

    @GetMapping("/categories")
    public ResponseEntity<ApiResponse<List<String>>> listCategories() {
        return ResponseEntity.ok(ApiResponse.ok("Categories fetched", catalogService.listCategories()));
    }
}
