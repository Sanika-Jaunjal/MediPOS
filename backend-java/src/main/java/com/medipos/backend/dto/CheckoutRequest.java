package com.medipos.backend.dto;

import jakarta.validation.constraints.Size;

public class CheckoutRequest {

    private Long addressId;

    @Size(max = 120)
    private String recipientName;

    @Size(max = 25)
    private String recipientPhone;

    @Size(max = 500)
    private String deliveryAddress;

    @Size(max = 100)
    private String deliveryCity;

    @Size(max = 20)
    private String deliveryPostalCode;

    private Long prescriptionId;

    @Size(max = 30)
    private String paymentMode = "COD"; // COD | UPI | CARD

    @Size(max = 400)
    private String orderNotes;

    @Size(max = 80)
    private String idempotencyKey;

    private Double customerLat;
    private Double customerLng;

    @Size(max = 80)
    private String gatewayOrderId;

    @Size(max = 80)
    private String gatewayPaymentId;

    @Size(max = 200)
    private String paymentSignature;

    public Long getAddressId() { return addressId; }
    public void setAddressId(Long addressId) { this.addressId = addressId; }

    public String getRecipientName() { return recipientName; }
    public void setRecipientName(String recipientName) { this.recipientName = recipientName; }

    public String getRecipientPhone() { return recipientPhone; }
    public void setRecipientPhone(String recipientPhone) { this.recipientPhone = recipientPhone; }

    public String getDeliveryAddress() { return deliveryAddress; }
    public void setDeliveryAddress(String deliveryAddress) { this.deliveryAddress = deliveryAddress; }

    public String getDeliveryCity() { return deliveryCity; }
    public void setDeliveryCity(String deliveryCity) { this.deliveryCity = deliveryCity; }

    public String getDeliveryPostalCode() { return deliveryPostalCode; }
    public void setDeliveryPostalCode(String deliveryPostalCode) { this.deliveryPostalCode = deliveryPostalCode; }

    public Long getPrescriptionId() { return prescriptionId; }
    public void setPrescriptionId(Long prescriptionId) { this.prescriptionId = prescriptionId; }

    public String getPaymentMode() { return paymentMode; }
    public void setPaymentMode(String paymentMode) { this.paymentMode = paymentMode; }

    public String getOrderNotes() { return orderNotes; }
    public void setOrderNotes(String orderNotes) { this.orderNotes = orderNotes; }

    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }

    public Double getCustomerLat() { return customerLat; }
    public void setCustomerLat(Double customerLat) { this.customerLat = customerLat; }

    public Double getCustomerLng() { return customerLng; }
    public void setCustomerLng(Double customerLng) { this.customerLng = customerLng; }

    public String getGatewayOrderId() { return gatewayOrderId; }
    public void setGatewayOrderId(String gatewayOrderId) { this.gatewayOrderId = gatewayOrderId; }

    public String getGatewayPaymentId() { return gatewayPaymentId; }
    public void setGatewayPaymentId(String gatewayPaymentId) { this.gatewayPaymentId = gatewayPaymentId; }

    public String getPaymentSignature() { return paymentSignature; }
    public void setPaymentSignature(String paymentSignature) { this.paymentSignature = paymentSignature; }
}
