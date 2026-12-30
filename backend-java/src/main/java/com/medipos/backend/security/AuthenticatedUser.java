package com.medipos.backend.security;

import java.io.Serializable;

public class AuthenticatedUser implements Serializable {

    private final Long userId;
    private final String email;
    private final String role;
    private final Long pharmacyId;
    private final String pharmacyCode;
    private final String userType; // STAFF or CUSTOMER

    public AuthenticatedUser(Long userId, String email, String role, Long pharmacyId, String pharmacyCode, String userType) {
        this.userId = userId;
        this.email = email;
        this.role = role;
        this.pharmacyId = pharmacyId;
        this.pharmacyCode = pharmacyCode;
        this.userType = userType;
    }

    public Long getUserId() { return userId; }
    public String getEmail() { return email; }
    public String getRole() { return role; }
    public Long getPharmacyId() { return pharmacyId; }
    public String getPharmacyCode() { return pharmacyCode; }
    public String getUserType() { return userType; }

    public boolean isSuperAdmin() {
        return "SUPER_ADMIN".equalsIgnoreCase(role);
    }

    public boolean isCustomer() {
        return "CUSTOMER".equalsIgnoreCase(role);
    }

    public boolean isDeliveryPartner() {
        return "DELIVERY_PARTNER".equalsIgnoreCase(role);
    }
}
