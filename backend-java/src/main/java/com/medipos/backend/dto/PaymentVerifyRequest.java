package com.medipos.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class PaymentVerifyRequest {
    @NotBlank(message = "gatewayOrderId is required")
    @Size(max = 80)
    private String gatewayOrderId;

    @NotBlank(message = "gatewayPaymentId is required")
    @Size(max = 80)
    private String gatewayPaymentId;

    @NotBlank(message = "paymentSignature is required")
    @Size(max = 200)
    private String paymentSignature;

    private Long orderId;

    private Boolean simulateFailure = false;

    @Size(max = 300)
    private String failureReason;

    public String getGatewayOrderId() { return gatewayOrderId; }
    public void setGatewayOrderId(String gatewayOrderId) { this.gatewayOrderId = gatewayOrderId; }
    public String getGatewayPaymentId() { return gatewayPaymentId; }
    public void setGatewayPaymentId(String gatewayPaymentId) { this.gatewayPaymentId = gatewayPaymentId; }
    public String getPaymentSignature() { return paymentSignature; }
    public void setPaymentSignature(String paymentSignature) { this.paymentSignature = paymentSignature; }
    public Long getOrderId() { return orderId; }
    public void setOrderId(Long orderId) { this.orderId = orderId; }
    public Boolean getSimulateFailure() { return simulateFailure; }
    public void setSimulateFailure(Boolean simulateFailure) { this.simulateFailure = simulateFailure; }
    public String getFailureReason() { return failureReason; }
    public void setFailureReason(String failureReason) { this.failureReason = failureReason; }
}
