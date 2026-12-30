package com.medipos.backend.service;

import com.medipos.backend.dto.*;
import com.medipos.backend.model.LicenseVerificationStatus;

import java.util.List;

public interface PharmacyService {
    PharmacyResponse registerPharmacy(PharmacyRequest request);
    List<PharmacyResponse> listPharmacies();
    PharmacyResponse getMyPharmacy();
    PharmacyResponse updateMyPharmacy(PharmacyUpdateRequest request);
    PharmacyResponse getPharmacyById(Long id);
    PharmacyResponse updatePharmacy(Long id, PharmacyUpdateRequest request);
    PharmacyResponse setActive(Long id, boolean active);
    PharmacyResponse updateAvailability(Long id, boolean onlineAvailable);
    PharmacyResponse updateLicenseStatus(Long id, LicenseVerificationStatus status, String notes);
}
