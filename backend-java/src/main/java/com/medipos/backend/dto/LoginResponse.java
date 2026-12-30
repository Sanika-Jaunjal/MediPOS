package com.medipos.backend.dto;

public class LoginResponse {

    private Long id;
    private String fullName;
    private String email;
    private String role;
    private String token;
    private Long pharmacyId;
    private String pharmacyCode;
    private String pharmacyName;

    public LoginResponse(Long id, String fullName, String email, String role, String token) {
        this(id, fullName, email, role, token, null, null, null);
    }

    public LoginResponse(Long id, String fullName, String email, String role, String token,
                         Long pharmacyId, String pharmacyCode, String pharmacyName) {
        this.id = id;
        this.fullName = fullName;
        this.email = email;
        this.role = role;
        this.token = token;
        this.pharmacyId = pharmacyId;
        this.pharmacyCode = pharmacyCode;
        this.pharmacyName = pharmacyName;
    }

    public Long getId() { return id; }
    public String getFullName() { return fullName; }
    public String getEmail() { return email; }
    public String getRole() { return role; }
    public String getToken() { return token; }
    public Long getPharmacyId() { return pharmacyId; }
    public String getPharmacyCode() { return pharmacyCode; }
    public String getPharmacyName() { return pharmacyName; }
}
