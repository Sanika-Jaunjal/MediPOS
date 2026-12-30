package com.medipos.backend.controller;

import com.medipos.backend.dto.ApiResponse;
import com.medipos.backend.dto.PrescriptionResponse;
import com.medipos.backend.model.Prescription;
import com.medipos.backend.security.TenantContext;
import com.medipos.backend.service.QuickMedOrderService;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Path;
import java.util.List;

@RestController
@RequestMapping("/api/v1/quickmed/prescriptions")
public class QuickMedPrescriptionController {

    private final QuickMedOrderService orderService;
    private final TenantContext tenantContext;

    public QuickMedPrescriptionController(QuickMedOrderService orderService, TenantContext tenantContext) {
        this.orderService = orderService;
        this.tenantContext = tenantContext;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<PrescriptionResponse>> uploadPrescription(
            @RequestParam("file") MultipartFile file,
            @RequestParam(required = false) Long pharmacyId,
            @RequestParam(required = false) String doctorName,
            @RequestParam(required = false) String patientNotes) {
        PrescriptionResponse res = orderService.uploadPrescription(
                tenantContext.requireCustomerId(), pharmacyId, doctorName, patientNotes, file);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Prescription uploaded successfully", res));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<PrescriptionResponse>>> listMyPrescriptions() {
        return ResponseEntity.ok(ApiResponse.ok("Prescriptions fetched",
                orderService.listCustomerPrescriptions(tenantContext.requireCustomerId())));
    }

    @GetMapping("/{id}/file")
    public ResponseEntity<Resource> downloadPrescription(@PathVariable Long id) throws Exception {
        Path filePath = orderService.getAuthorizedPrescriptionFile(id);
        Prescription rx = orderService.getPrescriptionEntity(id);
        Resource resource = new UrlResource(filePath.toUri());
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(rx.getContentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + rx.getOriginalFilename() + "\"")
                .body(resource);
    }
}
