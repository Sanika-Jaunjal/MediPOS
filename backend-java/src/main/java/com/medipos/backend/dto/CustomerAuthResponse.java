package com.medipos.backend.dto;

public class CustomerAuthResponse {

    private Long id;
    private String fullName;
    private String email;
    private String phone;
    private String role = "CUSTOMER";
    private String token;

    public CustomerAuthResponse(Long id, String fullName, String email, String phone, String token) {
        this.id = id;
        this.fullName = fullName;
        this.email = email;
        this.phone = phone;
        this.token = token;
    }

    public Long getId() { return id; }
    public String getFullName() { return fullName; }
    public String getEmail() { return email; }
    public String getPhone() { return phone; }
    public String getRole() { return role; }
    public String getToken() { return token; }
}
