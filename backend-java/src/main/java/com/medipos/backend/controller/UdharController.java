package com.medipos.backend.controller;

import com.medipos.backend.dto.ApiResponse;
import com.medipos.backend.exception.ResourceNotFoundException;
import com.medipos.backend.model.Pharmacy;
import com.medipos.backend.model.UdharRecord;
import com.medipos.backend.repository.PharmacyRepository;
import com.medipos.backend.repository.UdharRecordRepository;
import com.medipos.backend.security.TenantContext;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/udhar")
public class UdharController {

    private final UdharRecordRepository udharRepository;
    private final PharmacyRepository pharmacyRepository;
    private final TenantContext tenantContext;

    public UdharController(
            UdharRecordRepository udharRepository,
            PharmacyRepository pharmacyRepository,
            TenantContext tenantContext) {
        this.udharRepository = udharRepository;
        this.pharmacyRepository = pharmacyRepository;
        this.tenantContext = tenantContext;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<UdharRecord>>> getAll() {
        Long pharmacyId = tenantContext.isSuperAdmin()
                ? tenantContext.getCurrentPharmacyId()
                : tenantContext.resolvePharmacyId(null);
        List<UdharRecord> list = pharmacyId != null
                ? udharRepository.findByPharmacyIdOrderByCreatedAtDesc(pharmacyId)
                : udharRepository.findAllByOrderByCreatedAtDesc();
        return ResponseEntity.ok(ApiResponse.ok("Udhar records fetched", list));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','CASHIER','PHARMACIST')")
    @Transactional
    public ResponseEntity<ApiResponse<UdharRecord>> create(@RequestBody Map<String, Object> body) {
        Long pharmacyId = tenantContext.resolvePharmacyId(null);
        Pharmacy pharmacy = pharmacyId != null ? pharmacyRepository.findById(pharmacyId).orElse(null) : null;

        String partyName = body.get("partyName") != null ? String.valueOf(body.get("partyName")).trim() : "";
        if (partyName.isEmpty()) {
            throw new IllegalArgumentException("Customer / Party name is required");
        }

        String type = body.get("type") != null ? String.valueOf(body.get("type")).trim().toUpperCase() : "LEND";
        if (!type.equals("LEND") && !type.equals("BORROW")) {
            throw new IllegalArgumentException("Type must be LEND or BORROW");
        }

        BigDecimal totalAmount;
        try {
            totalAmount = new BigDecimal(String.valueOf(body.get("totalAmount"))).setScale(2, RoundingMode.HALF_UP);
        } catch (Exception ex) {
            throw new IllegalArgumentException("Valid amount is required");
        }
        if (totalAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Amount must be greater than 0");
        }

        UdharRecord record = new UdharRecord();
        record.setPharmacy(pharmacy);
        record.setPartyName(partyName);
        record.setPartyPhone(body.get("partyPhone") != null ? String.valueOf(body.get("partyPhone")).trim() : "—");
        record.setType(type);
        record.setTotalAmount(totalAmount);
        record.setPaidAmount(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
        record.setRemainingAmount(totalAmount);
        record.setStatus("PENDING");
        record.setInvoiceNumber(body.get("invoiceNumber") != null ? String.valueOf(body.get("invoiceNumber")).trim() : null);
        record.setNotes(body.get("notes") != null ? String.valueOf(body.get("notes")).trim() : null);

        if (body.get("dueDate") != null && !String.valueOf(body.get("dueDate")).isBlank()) {
            record.setDueDate(LocalDate.parse(String.valueOf(body.get("dueDate")).trim()));
        }

        UdharRecord saved = udharRepository.save(record);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Udhar record saved", saved));
    }

    @PostMapping("/{id}/pay")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','CASHIER','PHARMACIST')")
    @Transactional
    public ResponseEntity<ApiResponse<UdharRecord>> recordPayment(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        UdharRecord record = udharRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Udhar record not found with id: " + id));
        if (record.getPharmacy() != null) {
            tenantContext.assertPharmacyAccess(record.getPharmacy().getId());
        }

        BigDecimal payment;
        try {
            payment = new BigDecimal(String.valueOf(body.get("amount"))).setScale(2, RoundingMode.HALF_UP);
        } catch (Exception ex) {
            throw new IllegalArgumentException("Valid payment amount is required");
        }

        if (payment.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Payment amount must be greater than 0");
        }
        if (payment.compareTo(record.getRemainingAmount()) > 0) {
            throw new IllegalArgumentException(
                    "Payment (" + payment + ") exceeds remaining balance (" + record.getRemainingAmount() + ")");
        }

        BigDecimal nextPaid = record.getPaidAmount().add(payment).setScale(2, RoundingMode.HALF_UP);
        BigDecimal nextRemaining = record.getTotalAmount().subtract(nextPaid).setScale(2, RoundingMode.HALF_UP);

        record.setPaidAmount(nextPaid);
        record.setRemainingAmount(nextRemaining);
        record.setStatus(nextRemaining.compareTo(BigDecimal.ZERO) == 0 ? "SETTLED" : "PARTIAL");

        if (body.get("notes") != null && !String.valueOf(body.get("notes")).isBlank()) {
            record.setNotes(String.valueOf(body.get("notes")).trim());
        }

        UdharRecord saved = udharRepository.save(record);
        return ResponseEntity.ok(ApiResponse.ok("Payment recorded successfully", saved));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN')")
    @Transactional
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        UdharRecord record = udharRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Udhar record not found with id: " + id));
        if (record.getPharmacy() != null) {
            tenantContext.assertPharmacyAccess(record.getPharmacy().getId());
        }
        udharRepository.delete(record);
        return ResponseEntity.ok(ApiResponse.ok("Udhar record deleted", null));
    }
}
