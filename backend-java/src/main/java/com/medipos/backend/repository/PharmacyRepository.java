package com.medipos.backend.repository;

import com.medipos.backend.model.LicenseVerificationStatus;
import com.medipos.backend.model.Pharmacy;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PharmacyRepository extends JpaRepository<Pharmacy, Long> {
    Optional<Pharmacy> findByPharmacyCodeIgnoreCase(String pharmacyCode);
    boolean existsByPharmacyCodeIgnoreCase(String pharmacyCode);
    List<Pharmacy> findByActiveTrueAndOnlineAvailableTrueAndLicenseVerificationStatus(
            LicenseVerificationStatus status
    );
}
