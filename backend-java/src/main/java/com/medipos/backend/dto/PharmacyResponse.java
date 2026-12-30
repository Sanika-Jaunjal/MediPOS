package com.medipos.backend.dto;

import com.medipos.backend.model.LicenseVerificationStatus;
import java.time.LocalDateTime;

public class PharmacyResponse {

    private Long id;
    private String pharmacyCode;
    private String name;
    private String address;
    private String city;
    private String state;
    private String postalCode;
    private String phone;
    private String email;
    private String drugLicenseNumber;
    private String gstin;
    private LicenseVerificationStatus licenseVerificationStatus;
    private String licenseNotes;
    private Double latitude;
    private Double longitude;
    private boolean active;
    private boolean onlineAvailable;
    private String openingHours;
    private Long ownerUserId;
    private Double distanceKm;
    private Double roadDistanceKm;
    private Integer estimatedDeliveryMinutes;
    private String distanceSource;
    private Boolean withinDeliveryRadius;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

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

    public Double getDistanceKm() { return distanceKm; }
    public void setDistanceKm(Double distanceKm) { this.distanceKm = distanceKm; }

    public Double getRoadDistanceKm() { return roadDistanceKm; }
    public void setRoadDistanceKm(Double roadDistanceKm) { this.roadDistanceKm = roadDistanceKm; }

    public Integer getEstimatedDeliveryMinutes() { return estimatedDeliveryMinutes; }
    public void setEstimatedDeliveryMinutes(Integer estimatedDeliveryMinutes) { this.estimatedDeliveryMinutes = estimatedDeliveryMinutes; }

    public String getDistanceSource() { return distanceSource; }
    public void setDistanceSource(String distanceSource) { this.distanceSource = distanceSource; }

    public Boolean getWithinDeliveryRadius() { return withinDeliveryRadius; }
    public void setWithinDeliveryRadius(Boolean withinDeliveryRadius) { this.withinDeliveryRadius = withinDeliveryRadius; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
