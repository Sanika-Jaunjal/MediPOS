package com.medipos.backend.dto;

import com.medipos.backend.model.OrderStatus;
import java.time.LocalDateTime;

public class LiveTrackingResponse {
    private Long orderId;
    private String orderNumber;
    private OrderStatus status;
    private String statusNote;
    private String pharmacyName;
    private String pharmacyAddress;
    private Double pickupLat;
    private Double pickupLng;
    private Double dropLat;
    private Double dropLng;
    private boolean partnerLocationShared;
    private String partnerName;
    private String partnerPhone;
    private Double partnerLat;
    private Double partnerLng;
    private LocalDateTime partnerLocationUpdatedAt;
    private Double distanceKm;
    private Double roadDistanceKm;
    private Integer estimatedDeliveryMinutes;
    private String deliveryOtp;
    private LocalDateTime updatedAt;

    public Long getOrderId() { return orderId; }
    public void setOrderId(Long orderId) { this.orderId = orderId; }
    public String getOrderNumber() { return orderNumber; }
    public void setOrderNumber(String orderNumber) { this.orderNumber = orderNumber; }
    public OrderStatus getStatus() { return status; }
    public void setStatus(OrderStatus status) { this.status = status; }
    public String getStatusNote() { return statusNote; }
    public void setStatusNote(String statusNote) { this.statusNote = statusNote; }
    public String getPharmacyName() { return pharmacyName; }
    public void setPharmacyName(String pharmacyName) { this.pharmacyName = pharmacyName; }
    public String getPharmacyAddress() { return pharmacyAddress; }
    public void setPharmacyAddress(String pharmacyAddress) { this.pharmacyAddress = pharmacyAddress; }
    public Double getPickupLat() { return pickupLat; }
    public void setPickupLat(Double pickupLat) { this.pickupLat = pickupLat; }
    public Double getPickupLng() { return pickupLng; }
    public void setPickupLng(Double pickupLng) { this.pickupLng = pickupLng; }
    public Double getDropLat() { return dropLat; }
    public void setDropLat(Double dropLat) { this.dropLat = dropLat; }
    public Double getDropLng() { return dropLng; }
    public void setDropLng(Double dropLng) { this.dropLng = dropLng; }
    public boolean isPartnerLocationShared() { return partnerLocationShared; }
    public void setPartnerLocationShared(boolean partnerLocationShared) { this.partnerLocationShared = partnerLocationShared; }
    public String getPartnerName() { return partnerName; }
    public void setPartnerName(String partnerName) { this.partnerName = partnerName; }
    public String getPartnerPhone() { return partnerPhone; }
    public void setPartnerPhone(String partnerPhone) { this.partnerPhone = partnerPhone; }
    public Double getPartnerLat() { return partnerLat; }
    public void setPartnerLat(Double partnerLat) { this.partnerLat = partnerLat; }
    public Double getPartnerLng() { return partnerLng; }
    public void setPartnerLng(Double partnerLng) { this.partnerLng = partnerLng; }
    public LocalDateTime getPartnerLocationUpdatedAt() { return partnerLocationUpdatedAt; }
    public void setPartnerLocationUpdatedAt(LocalDateTime partnerLocationUpdatedAt) { this.partnerLocationUpdatedAt = partnerLocationUpdatedAt; }
    public Double getDistanceKm() { return distanceKm; }
    public void setDistanceKm(Double distanceKm) { this.distanceKm = distanceKm; }
    public Double getRoadDistanceKm() { return roadDistanceKm; }
    public void setRoadDistanceKm(Double roadDistanceKm) { this.roadDistanceKm = roadDistanceKm; }
    public Integer getEstimatedDeliveryMinutes() { return estimatedDeliveryMinutes; }
    public void setEstimatedDeliveryMinutes(Integer estimatedDeliveryMinutes) { this.estimatedDeliveryMinutes = estimatedDeliveryMinutes; }
    public String getDeliveryOtp() { return deliveryOtp; }
    public void setDeliveryOtp(String deliveryOtp) { this.deliveryOtp = deliveryOtp; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
