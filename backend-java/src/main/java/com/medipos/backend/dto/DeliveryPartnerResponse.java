package com.medipos.backend.dto;

public class DeliveryPartnerResponse {
    private Long id;
    private String fullName;
    private String email;
    private String phone;
    private String vehicleType;
    private String vehicleNumber;
    private boolean active;
    private boolean onlineAvailable;
    private boolean busy;
    private Double currentLatitude;
    private Double currentLongitude;
    private int completedDeliveries;
    private int rejectedAssignments;
    private int failedDeliveries;
    private Double avgDeliveryMinutes;
    private String role = "DELIVERY_PARTNER";
    private String token;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getVehicleType() { return vehicleType; }
    public void setVehicleType(String vehicleType) { this.vehicleType = vehicleType; }
    public String getVehicleNumber() { return vehicleNumber; }
    public void setVehicleNumber(String vehicleNumber) { this.vehicleNumber = vehicleNumber; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public boolean isOnlineAvailable() { return onlineAvailable; }
    public void setOnlineAvailable(boolean onlineAvailable) { this.onlineAvailable = onlineAvailable; }
    public boolean isBusy() { return busy; }
    public void setBusy(boolean busy) { this.busy = busy; }
    public Double getCurrentLatitude() { return currentLatitude; }
    public void setCurrentLatitude(Double currentLatitude) { this.currentLatitude = currentLatitude; }
    public Double getCurrentLongitude() { return currentLongitude; }
    public void setCurrentLongitude(Double currentLongitude) { this.currentLongitude = currentLongitude; }
    public int getCompletedDeliveries() { return completedDeliveries; }
    public void setCompletedDeliveries(int completedDeliveries) { this.completedDeliveries = completedDeliveries; }
    public int getRejectedAssignments() { return rejectedAssignments; }
    public void setRejectedAssignments(int rejectedAssignments) { this.rejectedAssignments = rejectedAssignments; }
    public int getFailedDeliveries() { return failedDeliveries; }
    public void setFailedDeliveries(int failedDeliveries) { this.failedDeliveries = failedDeliveries; }
    public Double getAvgDeliveryMinutes() { return avgDeliveryMinutes; }
    public void setAvgDeliveryMinutes(Double avgDeliveryMinutes) { this.avgDeliveryMinutes = avgDeliveryMinutes; }
    public String getRole() { return role; }
    public String getToken() { return token; }
    public void setToken(String token) { this.token = token; }
}
