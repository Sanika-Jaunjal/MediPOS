package com.medipos.backend.dto;

import com.medipos.backend.model.PrescriptionStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class PrescriptionVerifyRequest {

    @NotNull(message = "Prescription status (APPROVED or REJECTED) is required")
    private PrescriptionStatus status;

    @Size(max = 400)
    private String notes;

    public PrescriptionStatus getStatus() { return status; }
    public void setStatus(PrescriptionStatus status) { this.status = status; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
