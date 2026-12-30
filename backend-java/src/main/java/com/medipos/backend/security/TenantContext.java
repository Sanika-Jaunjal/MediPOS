package com.medipos.backend.security;

import com.medipos.backend.exception.ForbiddenException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
public class TenantContext {

    public AuthenticatedUser getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            return null;
        }
        if (auth.getDetails() instanceof AuthenticatedUser au) {
            return au;
        }
        // Support @WithMockUser in unit/slice tests
        String role = auth.getAuthorities().stream()
                .map(a -> a.getAuthority().replaceFirst("^ROLE_", ""))
                .findFirst()
                .orElse(null);
        return new AuthenticatedUser(null, auth.getName(), role, null, null,
                "CUSTOMER".equalsIgnoreCase(role) ? "CUSTOMER"
                        : ("DELIVERY_PARTNER".equalsIgnoreCase(role) ? "DELIVERY_PARTNER" : "STAFF"));
    }

    public boolean isSuperAdmin() {
        AuthenticatedUser user = getCurrentUser();
        return user != null && user.isSuperAdmin();
    }

    public Long getCurrentUserId() {
        AuthenticatedUser user = getCurrentUser();
        return user != null ? user.getUserId() : null;
    }

    public Long getCurrentPharmacyId() {
        AuthenticatedUser user = getCurrentUser();
        return user != null ? user.getPharmacyId() : null;
    }

    public Long resolvePharmacyId(Long requestedPharmacyId) {
        AuthenticatedUser user = getCurrentUser();
        if (user == null) {
            throw new ForbiddenException("Authentication required");
        }
        if (user.isCustomer() || user.isDeliveryPartner()) {
            throw new ForbiddenException("Access denied: staff privileges required");
        }
        if (user.isSuperAdmin()) {
            return requestedPharmacyId != null ? requestedPharmacyId : user.getPharmacyId();
        }
        if (user.getPharmacyId() == null) {
            throw new ForbiddenException("User is not assigned to any pharmacy");
        }
        if (requestedPharmacyId != null && !requestedPharmacyId.equals(user.getPharmacyId())) {
            throw new ForbiddenException("Access denied: cannot access another pharmacy's data");
        }
        return user.getPharmacyId();
    }

    public void assertPharmacyAccess(Long targetPharmacyId) {
        AuthenticatedUser user = getCurrentUser();
        if (user == null) {
            throw new ForbiddenException("Authentication required");
        }
        if (user.isSuperAdmin()) {
            return;
        }
        if (user.isCustomer() || user.isDeliveryPartner()) {
            throw new ForbiddenException("Access denied: staff privileges required");
        }
        if (user.getPharmacyId() == null || !user.getPharmacyId().equals(targetPharmacyId)) {
            throw new ForbiddenException("Access denied: resource belongs to a different pharmacy");
        }
    }

    public Long requireCustomerId() {
        AuthenticatedUser user = getCurrentUser();
        if (user == null || !user.isCustomer() || user.getUserId() == null) {
            throw new ForbiddenException("Customer authentication required");
        }
        return user.getUserId();
    }

    public Long requireDeliveryPartnerId() {
        AuthenticatedUser user = getCurrentUser();
        if (user == null || !user.isDeliveryPartner() || user.getUserId() == null) {
            throw new ForbiddenException("Delivery partner authentication required");
        }
        return user.getUserId();
    }
}
