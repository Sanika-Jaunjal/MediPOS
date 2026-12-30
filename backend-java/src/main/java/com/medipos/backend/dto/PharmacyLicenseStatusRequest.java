package com.medipos.backend.dto;

import com.medipos.backend.model.LicenseVerificationStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class PharmacyLicenseStatusRequest {

    @NotNull(message = "License verification status is required")
    private LicenseVerificationStatus status;

    @Size(max = 300)
    private String notes;

    public LicenseVerificationStatus getStatus() { return status; }
    public void setStatus(LicenseVerificationStatus status) { this.status = status; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
