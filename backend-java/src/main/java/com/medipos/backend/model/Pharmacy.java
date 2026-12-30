package com.medipos.backend.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "pharmacies", indexes = {
    @Index(name = "idx_pharmacy_code", columnList = "pharmacy_code"),
    @Index(name = "idx_pharmacy_discovery", columnList = "active, license_verification_status, online_available"),
    @Index(name = "idx_pharmacy_coords", columnList = "latitude, longitude")
})
public class Pharmacy {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "pharmacy_code", nullable = false, unique = true, length = 40)
    private String pharmacyCode;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(nullable = false, length = 300)
    private String address;

    @Column(length = 100)
    private String city;

    @Column(length = 100)
    private String state;

    @Column(name = "postal_code", length = 20)
    private String postalCode;

    @Column(nullable = false, length = 30)
    private String phone;

    @Column(length = 150)
    private String email;

    @Column(name = "drug_license_number", length = 80)
    private String drugLicenseNumber;

    @Column(length = 20)
    private String gstin;

    @Enumerated(EnumType.STRING)
    @Column(name = "license_verification_status", nullable = false, length = 20)
    private LicenseVerificationStatus licenseVerificationStatus = LicenseVerificationStatus.PENDING;

    @Column(name = "license_notes", length = 300)
    private String licenseNotes;

    @Column
    private Double latitude;

    @Column
    private Double longitude;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "online_available", nullable = false)
    private boolean onlineAvailable = false;

    @Column(name = "opening_hours", length = 100)
    private String openingHours = "08:00 AM - 10:00 PM";

    @Column(name = "owner_user_id")
    private Long ownerUserId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getPharmacyCode() { return pharmacyCode; }
    public void setPharmacyCode(String pharmacyCode) { this.pharmacyCode = pharmacyCode; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public String getState() { return state; }
    public void setState(String state) { this.state = state; }

    public String getPostalCode() { return postalCode; }
    public void setPostalCode(String postalCode) { this.postalCode = postalCode; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getDrugLicenseNumber() { return drugLicenseNumber; }
    public void setDrugLicenseNumber(String drugLicenseNumber) { this.drugLicenseNumber = drugLicenseNumber; }

    public String getGstin() { return gstin; }
    public void setGstin(String gstin) { this.gstin = gstin; }

    public LicenseVerificationStatus getLicenseVerificationStatus() { return licenseVerificationStatus; }
    public void setLicenseVerificationStatus(LicenseVerificationStatus licenseVerificationStatus) {
        this.licenseVerificationStatus = licenseVerificationStatus;
    }

    public String getLicenseNotes() { return licenseNotes; }
    public void setLicenseNotes(String licenseNotes) { this.licenseNotes = licenseNotes; }

    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }

    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }

    public boolean isOnlineAvailable() { return onlineAvailable; }
    public void setOnlineAvailable(boolean onlineAvailable) { this.onlineAvailable = onlineAvailable; }

    public String getOpeningHours() { return openingHours; }
    public void setOpeningHours(String openingHours) { this.openingHours = openingHours; }

    public Long getOwnerUserId() { return ownerUserId; }
    public void setOwnerUserId(Long ownerUserId) { this.ownerUserId = ownerUserId; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }

    public boolean isDiscoverableOnline() {
        return active && onlineAvailable && licenseVerificationStatus == LicenseVerificationStatus.VERIFIED;
    }
}
