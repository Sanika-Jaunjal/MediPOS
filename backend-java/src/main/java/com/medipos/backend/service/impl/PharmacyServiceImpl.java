package com.medipos.backend.service.impl;

import com.medipos.backend.dto.PharmacyRequest;
import com.medipos.backend.dto.PharmacyResponse;
import com.medipos.backend.dto.PharmacyUpdateRequest;
import com.medipos.backend.exception.DuplicateResourceException;
import com.medipos.backend.exception.ForbiddenException;
import com.medipos.backend.exception.ResourceNotFoundException;
import com.medipos.backend.model.LicenseVerificationStatus;
import com.medipos.backend.model.Pharmacy;
import com.medipos.backend.repository.PharmacyRepository;
import com.medipos.backend.security.AuthenticatedUser;
import com.medipos.backend.security.TenantContext;
import com.medipos.backend.service.PharmacyService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class PharmacyServiceImpl implements PharmacyService {

    private final PharmacyRepository pharmacyRepository;
    private final TenantContext tenantContext;

    public PharmacyServiceImpl(PharmacyRepository pharmacyRepository, TenantContext tenantContext) {
        this.pharmacyRepository = pharmacyRepository;
        this.tenantContext = tenantContext;
    }

    @Override
    @Transactional
    public PharmacyResponse registerPharmacy(PharmacyRequest request) {
        String code = request.getPharmacyCode().trim().toUpperCase();
        if (pharmacyRepository.existsByPharmacyCodeIgnoreCase(code)) {
            throw new DuplicateResourceException("Pharmacy code already exists: " + code);
        }
        Pharmacy p = new Pharmacy();
        p.setPharmacyCode(code);
        p.setName(request.getName().trim());
        p.setAddress(request.getAddress().trim());
        p.setCity(trimOrNull(request.getCity()));
        p.setState(trimOrNull(request.getState()));
        p.setPostalCode(trimOrNull(request.getPostalCode()));
        p.setPhone(request.getPhone().trim());
        p.setEmail(trimOrNull(request.getEmail()));
        p.setDrugLicenseNumber(trimOrNull(request.getDrugLicenseNumber()));
        p.setGstin(trimOrNull(request.getGstin()));
        p.setLatitude(request.getLatitude());
        p.setLongitude(request.getLongitude());
        p.setOpeningHours(request.getOpeningHours() != null && !request.getOpeningHours().isBlank()
                ? request.getOpeningHours().trim() : "08:00 AM - 10:00 PM");
        p.setActive(true);
        p.setLicenseVerificationStatus(LicenseVerificationStatus.PENDING);
        p.setOnlineAvailable(Boolean.TRUE.equals(request.getOnlineAvailable()));
        AuthenticatedUser user = tenantContext.getCurrentUser();
        if (user != null && !user.isSuperAdmin()) {
            p.setOwnerUserId(user.getUserId());
        }
        return toResponse(pharmacyRepository.save(p), null);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PharmacyResponse> listPharmacies() {
        if (tenantContext.isSuperAdmin()) {
            return pharmacyRepository.findAll().stream().map(p -> toResponse(p, null)).toList();
        }
        Long pharmacyId = tenantContext.resolvePharmacyId(null);
        if (pharmacyId == null) return List.of();
        Pharmacy p = pharmacyRepository.findById(pharmacyId)
                .orElseThrow(() -> new ResourceNotFoundException("Pharmacy not found with id: " + pharmacyId));
        return List.of(toResponse(p, null));
    }

    @Override
    @Transactional(readOnly = true)
    public PharmacyResponse getMyPharmacy() {
        Long pharmacyId = tenantContext.resolvePharmacyId(null);
        if (pharmacyId == null) {
            throw new ResourceNotFoundException("No pharmacy assigned to current user");
        }
        return toResponse(getEntity(pharmacyId), null);
    }

    @Override
    @Transactional
    public PharmacyResponse updateMyPharmacy(PharmacyUpdateRequest request) {
        Long pharmacyId = tenantContext.resolvePharmacyId(null);
        if (pharmacyId == null) {
            throw new ForbiddenException("No pharmacy assigned to current user");
        }
        return updatePharmacy(pharmacyId, request);
    }

    @Override
    @Transactional(readOnly = true)
    public PharmacyResponse getPharmacyById(Long id) {
        tenantContext.assertPharmacyAccess(id);
        return toResponse(getEntity(id), null);
    }

    @Override
    @Transactional
    public PharmacyResponse updatePharmacy(Long id, PharmacyUpdateRequest request) {
        tenantContext.assertPharmacyAccess(id);
        Pharmacy p = getEntity(id);
        p.setName(request.getName().trim());
        p.setAddress(request.getAddress().trim());
        p.setCity(trimOrNull(request.getCity()));
        p.setState(trimOrNull(request.getState()));
        p.setPostalCode(trimOrNull(request.getPostalCode()));
        p.setPhone(request.getPhone().trim());
        p.setEmail(trimOrNull(request.getEmail()));
        p.setDrugLicenseNumber(trimOrNull(request.getDrugLicenseNumber()));
        p.setGstin(trimOrNull(request.getGstin()));
        p.setLatitude(request.getLatitude());
        p.setLongitude(request.getLongitude());
        if (request.getOpeningHours() != null && !request.getOpeningHours().isBlank()) {
            p.setOpeningHours(request.getOpeningHours().trim());
        }
        return toResponse(pharmacyRepository.save(p), null);
    }

    @Override
    @Transactional
    public PharmacyResponse setActive(Long id, boolean active) {
        Pharmacy p = getEntity(id);
        p.setActive(active);
        if (!active) {
            p.setOnlineAvailable(false);
        }
        return toResponse(pharmacyRepository.save(p), null);
    }

    @Override
    @Transactional
    public PharmacyResponse updateAvailability(Long id, boolean onlineAvailable) {
        tenantContext.assertPharmacyAccess(id);
        Pharmacy p = getEntity(id);
        if (onlineAvailable && !p.isActive()) {
            throw new IllegalStateException("Cannot go online while pharmacy is deactivated");
        }
        p.setOnlineAvailable(onlineAvailable);
        return toResponse(pharmacyRepository.save(p), null);
    }

    @Override
    @Transactional
    public PharmacyResponse updateLicenseStatus(Long id, LicenseVerificationStatus status, String notes) {
        Pharmacy p = getEntity(id);
        p.setLicenseVerificationStatus(status);
        p.setLicenseNotes(trimOrNull(notes));
        if (status != LicenseVerificationStatus.VERIFIED) {
            p.setOnlineAvailable(false);
        }
        return toResponse(pharmacyRepository.save(p), null);
    }

    private Pharmacy getEntity(Long id) {
        return pharmacyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Pharmacy not found with id: " + id));
    }

    public static PharmacyResponse toResponse(Pharmacy p, Double distanceKm) {
        PharmacyResponse res = new PharmacyResponse();
        res.setId(p.getId());
        res.setPharmacyCode(p.getPharmacyCode());
        res.setName(p.getName());
        res.setAddress(p.getAddress());
        res.setCity(p.getCity());
        res.setState(p.getState());
        res.setPostalCode(p.getPostalCode());
        res.setPhone(p.getPhone());
        res.setEmail(p.getEmail());
        res.setDrugLicenseNumber(p.getDrugLicenseNumber());
        res.setGstin(p.getGstin());
        res.setLicenseVerificationStatus(p.getLicenseVerificationStatus());
        res.setLicenseNotes(p.getLicenseNotes());
        res.setLatitude(p.getLatitude());
        res.setLongitude(p.getLongitude());
        res.setActive(p.isActive());
        res.setOnlineAvailable(p.isOnlineAvailable());
        res.setOpeningHours(p.getOpeningHours());
        res.setOwnerUserId(p.getOwnerUserId());
        res.setDistanceKm(distanceKm);
        res.setCreatedAt(p.getCreatedAt());
        res.setUpdatedAt(p.getUpdatedAt());
        return res;
    }

    private String trimOrNull(String val) {
        if (val == null || val.isBlank()) return null;
        return val.trim();
    }
}
