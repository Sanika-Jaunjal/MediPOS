package com.medipos.backend.controller;

import com.medipos.backend.dto.ApiResponse;
import com.medipos.backend.dto.InvoiceRequest;
import com.medipos.backend.exception.ResourceNotFoundException;
import com.medipos.backend.model.Batch;
import com.medipos.backend.model.InventoryMovement;
import com.medipos.backend.model.Invoice;
import com.medipos.backend.model.InvoiceItem;
import com.medipos.backend.model.Medicine;
import com.medipos.backend.repository.BatchRepository;
import com.medipos.backend.repository.InventoryMovementRepository;
import com.medipos.backend.repository.InvoiceRepository;
import com.medipos.backend.repository.MedicineRepository;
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

    public BillingController(
            InvoiceRepository invoiceRepository,
            MedicineRepository medicineRepository,
            BatchRepository batchRepository,
            InventoryMovementRepository movementRepository) {
        this.invoiceRepository = invoiceRepository;
        this.medicineRepository = medicineRepository;
        this.batchRepository = batchRepository;
        this.movementRepository = movementRepository;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Invoice>>> getAllInvoices() {
        return ResponseEntity.ok(ApiResponse.ok("Invoices fetched", invoiceRepository.findAllByOrderByDateDesc()));
    }

    /**
     * Generates a GST Invoice and atomically deducts sold quantities from MySQL inventory.
     */
    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','CASHIER','PHARMACIST')")
    @Transactional
    public ResponseEntity<ApiResponse<Invoice>> createInvoice(@Valid @RequestBody InvoiceRequest req) {
        Invoice invoice = new Invoice();
        long nextNum = 1001 + invoiceRepository.count();
        invoice.setInvoiceNumber("INV-2026-" + nextNum);
        invoice.setDate(LocalDateTime.now());
        invoice.setCustomerName(req.getCustomerName() != null && !req.getCustomerName().isBlank()
                ? req.getCustomerName().trim() : "Walk-in Customer");
        invoice.setCustomerPhone(req.getCustomerPhone() != null && !req.getCustomerPhone().isBlank()
                ? req.getCustomerPhone().trim() : "—");
        invoice.setDoctorName(req.getDoctorName() != null && !req.getDoctorName().isBlank()
                ? req.getDoctorName().trim() : "Walk-in OTC");
        invoice.setPaymentMode(req.getPaymentMode() != null && !req.getPaymentMode().isBlank()
                ? req.getPaymentMode().trim() : "UPI");

        BigDecimal discountPct = req.getDiscountPercent() != null ? req.getDiscountPercent() : BigDecimal.ZERO;
        invoice.setDiscountPercent(discountPct);

        BigDecimal grossTotal = BigDecimal.ZERO;
        BigDecimal totalGst = BigDecimal.ZERO;

        LocalDate today = LocalDate.now();

        for (InvoiceRequest.CartItemRequest cartItem : req.getItems()) {
            if (cartItem.getQty() == null || cartItem.getQty() <= 0) {
                throw new IllegalArgumentException("Quantity must be greater than 0");
            }

            Medicine med = medicineRepository.findById(cartItem.getMedicineId())
                    .orElseThrow(() -> new ResourceNotFoundException("Medicine not found with id: " + cartItem.getMedicineId()));

            List<Batch> allBatches = batchRepository.findByMedicineIdOrderByExpiryDateAsc(med.getId());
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

                // FEFO (First Expired, First Out) deduction across active batches
                int remainingToDeduct = cartItem.getQty();
                billedBatchNumber = activeBatches.get(0).getBatchNumber();

                for (Batch batch : activeBatches) {
                    if (remainingToDeduct <= 0) break;
                    int take = Math.min(remainingToDeduct, batch.getQuantity());
                    batch.setQuantity(batch.getQuantity() - take);
                    batchRepository.save(batch);
                    remainingToDeduct -= take;

                    InventoryMovement movement = new InventoryMovement();
                    movement.setMedicine(med);
                    movement.setBatchNumber(batch.getBatchNumber());
                    movement.setMovementType("SALE");
                    movement.setQuantityChange(-take);
                    movement.setReason("POS Sale " + invoice.getInvoiceNumber() + " (FEFO)");
                    movement.setPerformedBy("POS Terminal #1");
                    movementRepository.save(movement);
                }

                // Sync Medicine active batch/expiry to next earliest non-expired batch with stock
                activeBatches.stream()
                        .filter(b -> b.getQuantity() > 0)
                        .findFirst()
                        .ifPresent(nextFefo -> {
                            med.setBatchNumber(nextFefo.getBatchNumber());
                            med.setExpiryDate(nextFefo.getExpiryDate());
                        });
            } else {
                // Legacy medicine without batch rows
                if (med.getExpiryDate() != null && med.getExpiryDate().isBefore(today)) {
                    throw new IllegalArgumentException(
                            med.getName() + " (Batch " + med.getBatchNumber() + ") is expired and cannot be sold");
                }
                if (med.getStock() < cartItem.getQty()) {
                    throw new IllegalArgumentException(
                            "Insufficient stock for " + med.getName() + " (Available: " + med.getStock() + ")");
                }

                InventoryMovement movement = new InventoryMovement();
                movement.setMedicine(med);
                movement.setBatchNumber(med.getBatchNumber());
                movement.setMovementType("SALE");
                movement.setQuantityChange(-cartItem.getQty());
                movement.setReason("POS Sale " + invoice.getInvoiceNumber());
                movement.setPerformedBy("POS Terminal #1");
                movementRepository.save(movement);
            }

            // Deduct total sold quantity from MySQL medicine stock (never negative)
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
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Invoice generated & inventory updated", saved));
    }
}
