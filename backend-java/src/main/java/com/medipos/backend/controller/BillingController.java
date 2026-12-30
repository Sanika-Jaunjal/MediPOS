package com.medipos.backend.controller;

import com.medipos.backend.dto.ApiResponse;
import com.medipos.backend.dto.InvoiceRequest;
import com.medipos.backend.exception.ResourceNotFoundException;
import com.medipos.backend.model.Batch;
import com.medipos.backend.model.InventoryMovement;
import com.medipos.backend.model.Invoice;
import com.medipos.backend.model.InvoiceItem;
import com.medipos.backend.model.Medicine;
import com.medipos.backend.model.Pharmacy;
import com.medipos.backend.model.UdharRecord;
import com.medipos.backend.repository.BatchRepository;
import com.medipos.backend.repository.InventoryMovementRepository;
import com.medipos.backend.repository.InvoiceRepository;
import com.medipos.backend.repository.MedicineRepository;
import com.medipos.backend.repository.PharmacyRepository;
import com.medipos.backend.repository.UdharRecordRepository;
import com.medipos.backend.security.TenantContext;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/v1/billing/invoices")
public class BillingController {

    private final InvoiceRepository invoiceRepository;
    private final MedicineRepository medicineRepository;
    private final BatchRepository batchRepository;
    private final InventoryMovementRepository movementRepository;
    private final UdharRecordRepository udharRepository;
    private final PharmacyRepository pharmacyRepository;
    private final TenantContext tenantContext;

    public BillingController(
            InvoiceRepository invoiceRepository,
            MedicineRepository medicineRepository,
            BatchRepository batchRepository,
            InventoryMovementRepository movementRepository,
            UdharRecordRepository udharRepository,
            PharmacyRepository pharmacyRepository,
            TenantContext tenantContext) {
        this.invoiceRepository = invoiceRepository;
        this.medicineRepository = medicineRepository;
        this.batchRepository = batchRepository;
        this.movementRepository = movementRepository;
        this.udharRepository = udharRepository;
        this.pharmacyRepository = pharmacyRepository;
        this.tenantContext = tenantContext;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Invoice>>> getAllInvoices() {
        Long pharmacyId = tenantContext.isSuperAdmin()
                ? tenantContext.getCurrentPharmacyId()
                : tenantContext.resolvePharmacyId(null);
        List<Invoice> list = pharmacyId != null
                ? invoiceRepository.findByPharmacyIdOrderByDateDesc(pharmacyId)
                : invoiceRepository.findAllByOrderByDateDesc();
        return ResponseEntity.ok(ApiResponse.ok("Invoices fetched", list));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','CASHIER','PHARMACIST')")
    @Transactional
    public ResponseEntity<ApiResponse<Invoice>> createInvoice(@Valid @RequestBody InvoiceRequest req) {
        Long pharmacyId = tenantContext.resolvePharmacyId(null);
        Pharmacy pharmacy = pharmacyId != null
                ? pharmacyRepository.findById(pharmacyId)
                    .orElseThrow(() -> new ResourceNotFoundException("Pharmacy not found with id: " + pharmacyId))
                : pharmacyRepository.findAll().stream().findFirst().orElse(null);

        Invoice invoice = new Invoice();
        invoice.setPharmacy(pharmacy);
        invoice.setOrderSource("POS");
        long nextNum = 1001 + (pharmacy != null ? invoiceRepository.countByPharmacyId(pharmacy.getId()) : invoiceRepository.count());
        String codePrefix = pharmacy != null ? pharmacy.getPharmacyCode() + "-" : "";
        invoice.setInvoiceNumber("INV-" + codePrefix + LocalDate.now().getYear() + "-" + nextNum);
        invoice.setDate(LocalDateTime.now());
        invoice.setCustomerName(req.getCustomerName() != null && !req.getCustomerName().isBlank()
                ? req.getCustomerName().trim() : "Walk-in Customer");
        invoice.setCustomerPhone(req.getCustomerPhone() != null && !req.getCustomerPhone().isBlank()
                ? req.getCustomerPhone().trim() : "—");
        invoice.setDoctorName(req.getDoctorName() != null && !req.getDoctorName().isBlank()
                ? req.getDoctorName().trim() : "Walk-in OTC");
        String resolvedPaymentMode = req.getPaymentMode() != null && !req.getPaymentMode().isBlank()
                ? req.getPaymentMode().trim() : "UPI";
        if ("Udhar".equalsIgnoreCase(resolvedPaymentMode)
                && (req.getCustomerName() == null || req.getCustomerName().isBlank())) {
            throw new IllegalArgumentException("Customer / Patient Name is required for Udhar (Credit) billing");
        }
        invoice.setPaymentMode(resolvedPaymentMode);

        BigDecimal discountPct = req.getDiscountPercent() != null ? req.getDiscountPercent() : BigDecimal.ZERO;
        invoice.setDiscountPercent(discountPct);

        BigDecimal grossTotal = BigDecimal.ZERO;
        BigDecimal totalGst = BigDecimal.ZERO;
        LocalDate today = LocalDate.now();

        for (InvoiceRequest.CartItemRequest cartItem : req.getItems()) {
            if (cartItem.getQty() == null || cartItem.getQty() <= 0) {
                throw new IllegalArgumentException("Quantity must be greater than 0");
            }

            Medicine med = medicineRepository.findByIdForUpdate(cartItem.getMedicineId())
                    .orElseThrow(() -> new ResourceNotFoundException("Medicine not found with id: " + cartItem.getMedicineId()));

            if (med.getPharmacy() != null) {
                tenantContext.assertPharmacyAccess(med.getPharmacy().getId());
            }

            List<Batch> allBatches = batchRepository.findByMedicineIdOrderByExpiryDateAscForUpdate(med.getId());
            List<Batch> activeBatches = allBatches.stream()
                    .filter(b -> b.getQuantity() != null && b.getQuantity() > 0 && !b.getExpiryDate().isBefore(today))
                    .toList();

            String billedBatchNumber = med.getBatchNumber();

            if (!allBatches.isEmpty()) {
                int nonExpiredAvailable = activeBatches.stream()
                        .mapToInt(Batch::getQuantity)
                        .sum();
                if (nonExpiredAvailable == 0) {
                    throw new IllegalArgumentException(
                            med.getName() + " has no non-expired stock available for sale");
                }
                if (nonExpiredAvailable < cartItem.getQty()) {
                    throw new IllegalArgumentException(
                            "Insufficient non-expired stock for " + med.getName() + " (Available: " + nonExpiredAvailable + ")");
                }

                int remainingToDeduct = cartItem.getQty();
                billedBatchNumber = activeBatches.get(0).getBatchNumber();

                for (Batch batch : activeBatches) {
                    if (remainingToDeduct <= 0) break;
                    int take = Math.min(remainingToDeduct, batch.getQuantity());
                    batch.setQuantity(batch.getQuantity() - take);
                    batchRepository.save(batch);
                    remainingToDeduct -= take;

                    InventoryMovement movement = new InventoryMovement();
                    movement.setPharmacy(med.getPharmacy());
                    movement.setMedicine(med);
                    movement.setBatchNumber(batch.getBatchNumber());
                    movement.setMovementType("SALE");
                    movement.setQuantityChange(-take);
                    movement.setReason("POS Sale " + invoice.getInvoiceNumber() + " (FEFO)");
                    movement.setPerformedBy("POS Terminal #1");
                    movementRepository.save(movement);
                }

                activeBatches.stream()
                        .filter(b -> b.getQuantity() > 0)
                        .findFirst()
                        .ifPresent(nextFefo -> {
                            med.setBatchNumber(nextFefo.getBatchNumber());
                            med.setExpiryDate(nextFefo.getExpiryDate());
                        });
            } else {
                if (med.getExpiryDate() != null && med.getExpiryDate().isBefore(today)) {
                    throw new IllegalArgumentException(
                            med.getName() + " (Batch " + med.getBatchNumber() + ") is expired and cannot be sold");
                }
                if (med.getStock() < cartItem.getQty()) {
                    throw new IllegalArgumentException(
                            "Insufficient stock for " + med.getName() + " (Available: " + med.getStock() + ")");
                }

                InventoryMovement movement = new InventoryMovement();
                movement.setPharmacy(med.getPharmacy());
                movement.setMedicine(med);
                movement.setBatchNumber(med.getBatchNumber());
                movement.setMovementType("SALE");
                movement.setQuantityChange(-cartItem.getQty());
                movement.setReason("POS Sale " + invoice.getInvoiceNumber());
                movement.setPerformedBy("POS Terminal #1");
                movementRepository.save(movement);
            }

            med.setStock(Math.max(0, med.getStock() - cartItem.getQty()));
            medicineRepository.save(med);

            InvoiceItem item = new InvoiceItem();
            item.setInvoice(invoice);
            item.setMedicineId(med.getId());
            item.setName(med.getName());
            item.setBatchNumber(billedBatchNumber);
            item.setQty(cartItem.getQty());
            item.setMrp(med.getMrp());
            item.setGstRate(med.getGstRate());
            invoice.getItems().add(item);

            BigDecimal lineMrp = med.getMrp().multiply(BigDecimal.valueOf(cartItem.getQty()));
            BigDecimal discountFactor = BigDecimal.ONE.subtract(
                    discountPct.divide(BigDecimal.valueOf(100), 6, RoundingMode.HALF_UP));
            BigDecimal discountedLine = lineMrp.multiply(discountFactor);
            BigDecimal gstDivisor = BigDecimal.ONE.add(
                    BigDecimal.valueOf(med.getGstRate()).divide(BigDecimal.valueOf(100), 6, RoundingMode.HALF_UP));
            BigDecimal base = discountedLine.divide(gstDivisor, 2, RoundingMode.HALF_UP);
            BigDecimal gstAmt = discountedLine.subtract(base);

            grossTotal = grossTotal.add(lineMrp);
            totalGst = totalGst.add(gstAmt);
        }

        BigDecimal discountAmount = grossTotal
                .multiply(discountPct)
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        BigDecimal netPayable = grossTotal.subtract(discountAmount).setScale(2, RoundingMode.HALF_UP);

        invoice.setGrossTotal(grossTotal.setScale(2, RoundingMode.HALF_UP));
        invoice.setDiscountAmount(discountAmount);
        invoice.setTotalGst(totalGst.setScale(2, RoundingMode.HALF_UP));
        invoice.setNetPayable(netPayable);

        Invoice saved = invoiceRepository.save(invoice);

        if ("Udhar".equalsIgnoreCase(saved.getPaymentMode())) {
            UdharRecord udhar = new UdharRecord();
            udhar.setPharmacy(pharmacy);
            udhar.setPartyName(saved.getCustomerName());
            udhar.setPartyPhone(saved.getCustomerPhone());
            udhar.setType("LEND");
            udhar.setTotalAmount(saved.getNetPayable());
            udhar.setPaidAmount(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            udhar.setRemainingAmount(saved.getNetPayable());
            udhar.setStatus("PENDING");
            udhar.setInvoiceNumber(saved.getInvoiceNumber());
            udhar.setNotes("POS Udhar Sale (" + saved.getInvoiceNumber() + ")");
            udharRepository.save(udhar);
        }

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Invoice generated & inventory updated", saved));
    }
}
