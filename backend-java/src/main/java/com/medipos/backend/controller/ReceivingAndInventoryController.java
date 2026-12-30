package com.medipos.backend.controller;

import com.medipos.backend.dto.*;
import com.medipos.backend.exception.ResourceNotFoundException;
import com.medipos.backend.model.*;
import com.medipos.backend.repository.*;
import com.medipos.backend.security.TenantContext;
import com.medipos.backend.service.MedicineService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/v1")
public class ReceivingAndInventoryController {

    private final MedicineRepository medicineRepository;
    private final BatchRepository batchRepository;
    private final InventoryMovementRepository movementRepository;
    private final MedicineService medicineService;
    private final TenantContext tenantContext;

    public ReceivingAndInventoryController(
            MedicineRepository medicineRepository,
            BatchRepository batchRepository,
            InventoryMovementRepository movementRepository,
            MedicineService medicineService,
            TenantContext tenantContext) {
        this.medicineRepository = medicineRepository;
        this.batchRepository = batchRepository;
        this.movementRepository = movementRepository;
        this.medicineService = medicineService;
        this.tenantContext = tenantContext;
    }

    @PostMapping("/receiving/scan")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','INVENTORY_MANAGER','PURCHASE_MANAGER','PHARMACIST')")
    @Transactional
    public ResponseEntity<ApiResponse<Map<String, Object>>> receiveFromScan(
            @Valid @RequestBody ScanReceiveRequest req) {

        if (req.getExpiryDate().isBefore(LocalDate.now())) {
            throw new IllegalArgumentException(
                    "Cannot receive expired medicine (Expiry: " + req.getExpiryDate() + ")");
        }

        Long pharmacyId = tenantContext.resolvePharmacyId(null);
        String normalizedBatch = req.getBatchNumber().trim().toUpperCase();

        Optional<Medicine> existingOpt = Optional.empty();
        if (req.getBarcode() != null && !req.getBarcode().isBlank()) {
            existingOpt = pharmacyId != null
                    ? medicineRepository.findByPharmacyIdAndBarcode(pharmacyId, req.getBarcode().trim())
                    : medicineRepository.findByBarcode(req.getBarcode().trim());
        }
        if (existingOpt.isEmpty()) {
            existingOpt = pharmacyId != null
                    ? medicineRepository.findByPharmacyIdAndNameIgnoreCase(pharmacyId, req.getMedicineName().trim())
                    : medicineRepository.findByNameIgnoreCase(req.getMedicineName().trim());
        }

        if (existingOpt.isPresent()) {
            Medicine med = existingOpt.get();
            med.setStock(med.getStock() + req.getQuantity());
            if (req.getBarcode() != null && !req.getBarcode().isBlank() && (med.getBarcode() == null || med.getBarcode().isBlank())) {
                med.setBarcode(req.getBarcode().trim());
            }
            if (req.getPackSize() != null && !req.getPackSize().isBlank()) {
                med.setPackSize(req.getPackSize().trim());
            }
            med.setMrp(req.getMrp());
            if (req.getPurchasePrice() != null) {
                med.setPurchasePrice(req.getPurchasePrice());
            }

            Batch batch = batchRepository.findByMedicineIdAndBatchNumberIgnoreCase(med.getId(), normalizedBatch)
                    .orElseGet(Batch::new);
            batch.setPharmacy(med.getPharmacy());
            batch.setMedicine(med);
            batch.setSupplier(med.getSupplier());
            batch.setBatchNumber(normalizedBatch);
            batch.setExpiryDate(req.getExpiryDate());
            batch.setQuantity((batch.getQuantity() != null ? batch.getQuantity() : 0) + req.getQuantity());
            batch.setPurchasePrice(med.getPurchasePrice());
            batch.setMrp(req.getMrp());
            batchRepository.save(batch);

            batchRepository.findByMedicineIdOrderByExpiryDateAsc(med.getId()).stream()
                    .filter(b -> b.getQuantity() > 0 && !b.getExpiryDate().isBefore(LocalDate.now()))
                    .findFirst()
                    .ifPresent(fefo -> {
                        med.setBatchNumber(fefo.getBatchNumber());
                        med.setExpiryDate(fefo.getExpiryDate());
                    });

            Medicine saved = medicineRepository.save(med);

            InventoryMovement log = new InventoryMovement();
            log.setPharmacy(saved.getPharmacy());
            log.setMedicine(saved);
            log.setBatchNumber(normalizedBatch);
            log.setMovementType("STOCK_IN");
            log.setQuantityChange(req.getQuantity());
            log.setReason("Smart " + req.getSource() + " Receiving (Batch " + normalizedBatch + ")");
            log.setPerformedBy("Smart Scanner");
            movementRepository.save(log);

            MedicineResponse response = medicineService.getMedicineById(saved.getId());
            return ResponseEntity.ok(ApiResponse.ok(
                    "Existing medicine stock updated via " + req.getSource(),
                    Map.of("action", "UPDATED", "medicine", response)
            ));
        }

        MedicineRequest createReq = new MedicineRequest();
        createReq.setName(req.getMedicineName());
        createReq.setGenericName(req.getGenericName());
        createReq.setManufacturer(req.getManufacturer());
        createReq.setCategory(req.getCategory());
        createReq.setSchedule(req.getSchedule());
        createReq.setBatchNumber(req.getBatchNumber());
        createReq.setBarcode(req.getBarcode());
        createReq.setHsnCode(req.getHsnCode());
        createReq.setPackSize(req.getPackSize());
        createReq.setStock(req.getQuantity());
        createReq.setReorderLevel(25);
        createReq.setMrp(req.getMrp());
        createReq.setPurchasePrice(req.getPurchasePrice() != null
                ? req.getPurchasePrice()
                : req.getMrp().multiply(BigDecimal.valueOf(0.75)).setScale(2, RoundingMode.HALF_UP));
        createReq.setGstRate(req.getGstRate());
        createReq.setExpiryDate(req.getExpiryDate());
        createReq.setSupplierId(req.getSupplierId());
        createReq.setRackLocation(req.getRackLocation());

        MedicineResponse created = medicineService.createMedicineForPharmacy(createReq, pharmacyId);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(
                "New medicine SKU created and stocked via " + req.getSource(),
                Map.of("action", "CREATED", "medicine", created)
        ));
    }

    @PostMapping("/receiving/ocr-parse")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','INVENTORY_MANAGER','PURCHASE_MANAGER','PHARMACIST')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> parseOcrText(@RequestBody Map<String, String> body) {
        String text = body.getOrDefault("rawText", "");
        List<String> lines = Arrays.stream(text.split("\\r?\\n"))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();

        Matcher batchMatcher = Pattern.compile("(?:B\\.?No\\.?|Batch)\\s*[:-]?\\s*([A-Z0-9-]+)", Pattern.CASE_INSENSITIVE).matcher(text);
        Matcher expMatcher = Pattern.compile("EXP\\s*[:-]?\\s*(\\d{2})[/-](\\d{4})", Pattern.CASE_INSENSITIVE).matcher(text);
        Matcher mrpMatcher = Pattern.compile("M\\.?R\\.?P\\.?\\s*(?:Rs\\.?|₹)?\\s*([\\d.]+)", Pattern.CASE_INSENSITIVE).matcher(text);

        String batch = batchMatcher.find() ? batchMatcher.group(1).toUpperCase() : "OCR" + (System.currentTimeMillis() % 100000);
        LocalDate expiry = LocalDate.of(2028, 6, 30);
        if (expMatcher.find()) {
            int month = Integer.parseInt(expMatcher.group(1));
            int year = Integer.parseInt(expMatcher.group(2));
            expiry = LocalDate.of(year, Math.min(12, Math.max(1, month)), 28);
        }
        BigDecimal mrp = mrpMatcher.find() ? new BigDecimal(mrpMatcher.group(1)) : new BigDecimal("120.00");
        BigDecimal purchase = mrp.multiply(new BigDecimal("0.75")).setScale(2, RoundingMode.HALF_UP);

        Map<String, Object> extracted = new LinkedHashMap<>();
        extracted.put("medicineName", lines.size() > 1 ? lines.get(1) : (lines.isEmpty() ? "Scanned Medicine" : lines.get(0)));
        extracted.put("genericName", lines.size() > 2 ? lines.get(2) : "Composition extracted via OCR");
        extracted.put("manufacturer", lines.isEmpty() ? "Detected Pharma Ltd" : lines.get(0));
        extracted.put("batchNumber", batch);
        extracted.put("expiryDate", expiry.toString());
        extracted.put("mrp", mrp);
        extracted.put("purchasePrice", purchase);
        extracted.put("quantity", 20);
        extracted.put("gstRate", 12);

        return ResponseEntity.ok(ApiResponse.ok("OCR text parsed successfully", extracted));
    }

    @GetMapping("/inventory/logs")
    public ResponseEntity<ApiResponse<List<InventoryMovementResponse>>> getInventoryLogs() {
        Long pharmacyId = tenantContext.isSuperAdmin()
                ? tenantContext.getCurrentPharmacyId()
                : tenantContext.resolvePharmacyId(null);
        List<InventoryMovement> raw = pharmacyId != null
                ? movementRepository.findByPharmacyIdOrderByCreatedAtDesc(pharmacyId)
                : movementRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt"));

        List<InventoryMovementResponse> logs = raw.stream()
                .map(m -> {
                    InventoryMovementResponse res = new InventoryMovementResponse();
                    res.setId(m.getId());
                    res.setDate(m.getCreatedAt());
                    res.setMedicineId(m.getMedicine().getId());
                    res.setMedicineName(m.getMedicine().getName());
                    res.setBatchNumber(m.getBatchNumber());
                    res.setType(m.getMovementType());
                    res.setQtyChange(m.getQuantityChange());
                    res.setReason(m.getReason());
                    res.setPerformedBy(m.getPerformedBy());
                    return res;
                })
                .toList();
        return ResponseEntity.ok(ApiResponse.ok("Inventory logs fetched", logs));
    }

    @PostMapping("/inventory/adjust")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','INVENTORY_MANAGER','PHARMACIST')")
    @Transactional
    public ResponseEntity<ApiResponse<MedicineResponse>> adjustStock(
            @Valid @RequestBody StockAdjustmentRequest req) {
        Medicine med = medicineRepository.findByIdForUpdate(req.getMedicineId())
                .orElseThrow(() -> new ResourceNotFoundException("Medicine not found with id: " + req.getMedicineId()));
        if (med.getPharmacy() != null) {
            tenantContext.assertPharmacyAccess(med.getPharmacy().getId());
        }

        int nextStock = med.getStock() + req.getQtyDelta();
        if (nextStock < 0) {
            throw new IllegalArgumentException(
                    "Stock cannot be negative (Available: " + med.getStock() + ", Requested delta: " + req.getQtyDelta() + ")");
        }
        med.setStock(nextStock);
        medicineRepository.save(med);

        // Keep batch stock synchronized when adjusting
        List<Batch> batches = batchRepository.findByMedicineIdOrderByExpiryDateAscForUpdate(med.getId());
        if (!batches.isEmpty()) {
            if (req.getQtyDelta() > 0) {
                Batch latest = batches.get(batches.size() - 1);
                latest.setQuantity((latest.getQuantity() != null ? latest.getQuantity() : 0) + req.getQtyDelta());
                batchRepository.save(latest);
            } else {
                int toSubtract = Math.abs(req.getQtyDelta());
                for (Batch b : batches) {
                    if (toSubtract <= 0) break;
                    int avail = b.getQuantity() != null ? b.getQuantity() : 0;
                    int take = Math.min(avail, toSubtract);
                    b.setQuantity(avail - take);
                    batchRepository.save(b);
                    toSubtract -= take;
                }
            }
        }

        InventoryMovement log = new InventoryMovement();
        log.setPharmacy(med.getPharmacy());
        log.setMedicine(med);
        log.setBatchNumber(med.getBatchNumber());
        log.setMovementType(req.getType() != null ? req.getType() : "ADJUSTMENT");
        log.setQuantityChange(req.getQtyDelta());
        log.setReason(req.getReason() != null && !req.getReason().isBlank() ? req.getReason() : "Manual stock adjustment");
        log.setPerformedBy(req.getPerformedBy() != null ? req.getPerformedBy() : "Admin");
        movementRepository.save(log);

        return ResponseEntity.ok(ApiResponse.ok("Stock adjusted successfully", medicineService.getMedicineById(med.getId())));
    }
}
