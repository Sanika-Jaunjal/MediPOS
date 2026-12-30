package com.medipos.backend.dto;

import jakarta.validation.constraints.NotNull;

public class PharmacyAvailabilityRequest {

    @NotNull(message = "onlineAvailable flag is required")
    private Boolean onlineAvailable;

    public Boolean getOnlineAvailable() { return onlineAvailable; }
    public void setOnlineAvailable(Boolean onlineAvailable) { this.onlineAvailable = onlineAvailable; }
}
