package com.medipos.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Customer-safe projection of MediPOS Medicine + live pharmacy availability.
 * Intentionally omits internal fields like purchasePrice, supplierId, and rackLocation.
 */
public class CustomerMedicineResponse {

    private Long id;
    private String name;
    private String genericName;
    private String category;
    private String manufacturer;
    private String schedule;
    private boolean requiresPrescription;
    private String packSize;
    private String hsnCode;
    private BigDecimal mrp;
    private Integer gstRate;
    private int availableStock;
    private String availabilityStatus; // IN_STOCK | LOW_STOCK | OUT_OF_STOCK
    private LocalDate nearestExpiryDate;

    private Long pharmacyId;
    private String pharmacyCode;
    private String pharmacyName;
    private String pharmacyAddress;
    private String pharmacyCity;
    private String pharmacyPhone;
    private String openingHours;
    private boolean pharmacyOnline;
    private Double distanceKm;
    private Double roadDistanceKm;
    private Integer estimatedDeliveryMinutes;
    private String distanceSource;
    private Boolean withinDeliveryRadius;
    private Double smartScore;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getGenericName() { return genericName; }
    public void setGenericName(String genericName) { this.genericName = genericName; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getManufacturer() { return manufacturer; }
    public void setManufacturer(String manufacturer) { this.manufacturer = manufacturer; }

    public String getSchedule() { return schedule; }
    public void setSchedule(String schedule) { this.schedule = schedule; }

    public boolean isRequiresPrescription() { return requiresPrescription; }
    public void setRequiresPrescription(boolean requiresPrescription) { this.requiresPrescription = requiresPrescription; }

    public String getPackSize() { return packSize; }
    public void setPackSize(String packSize) { this.packSize = packSize; }

    public String getHsnCode() { return hsnCode; }
    public void setHsnCode(String hsnCode) { this.hsnCode = hsnCode; }

    public BigDecimal getMrp() { return mrp; }
    public void setMrp(BigDecimal mrp) { this.mrp = mrp; }

    public Integer getGstRate() { return gstRate; }
    public void setGstRate(Integer gstRate) { this.gstRate = gstRate; }

    public int getAvailableStock() { return availableStock; }
    public void setAvailableStock(int availableStock) { this.availableStock = availableStock; }

    public String getAvailabilityStatus() { return availabilityStatus; }
    public void setAvailabilityStatus(String availabilityStatus) { this.availabilityStatus = availabilityStatus; }

    public LocalDate getNearestExpiryDate() { return nearestExpiryDate; }
    public void setNearestExpiryDate(LocalDate nearestExpiryDate) { this.nearestExpiryDate = nearestExpiryDate; }

    public Long getPharmacyId() { return pharmacyId; }
    public void setPharmacyId(Long pharmacyId) { this.pharmacyId = pharmacyId; }

    public String getPharmacyCode() { return pharmacyCode; }
    public void setPharmacyCode(String pharmacyCode) { this.pharmacyCode = pharmacyCode; }

    public String getPharmacyName() { return pharmacyName; }
    public void setPharmacyName(String pharmacyName) { this.pharmacyName = pharmacyName; }

    public String getPharmacyAddress() { return pharmacyAddress; }
    public void setPharmacyAddress(String pharmacyAddress) { this.pharmacyAddress = pharmacyAddress; }

    public String getPharmacyCity() { return pharmacyCity; }
    public void setPharmacyCity(String pharmacyCity) { this.pharmacyCity = pharmacyCity; }

    public String getPharmacyPhone() { return pharmacyPhone; }
    public void setPharmacyPhone(String pharmacyPhone) { this.pharmacyPhone = pharmacyPhone; }

    public String getOpeningHours() { return openingHours; }
    public void setOpeningHours(String openingHours) { this.openingHours = openingHours; }

    public boolean isPharmacyOnline() { return pharmacyOnline; }
    public void setPharmacyOnline(boolean pharmacyOnline) { this.pharmacyOnline = pharmacyOnline; }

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

    public Double getSmartScore() { return smartScore; }
    public void setSmartScore(Double smartScore) { this.smartScore = smartScore; }
}
