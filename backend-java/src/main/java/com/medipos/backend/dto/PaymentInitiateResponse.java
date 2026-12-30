package com.medipos.backend.dto;

import java.math.BigDecimal;

public class PaymentInitiateResponse {
    private String gatewayOrderId;
    private BigDecimal amount;
    private long amountInPaise;
    private String currency = "INR";
    private boolean sandboxMode;
    private String sandboxHintPaymentId;
    private String sandboxHintSignature;

    public String getGatewayOrderId() { return gatewayOrderId; }
    public void setGatewayOrderId(String gatewayOrderId) { this.gatewayOrderId = gatewayOrderId; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public long getAmountInPaise() { return amountInPaise; }
    public void setAmountInPaise(long amountInPaise) { this.amountInPaise = amountInPaise; }
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }
    public boolean isSandboxMode() { return sandboxMode; }
    public void setSandboxMode(boolean sandboxMode) { this.sandboxMode = sandboxMode; }
    public String getSandboxHintPaymentId() { return sandboxHintPaymentId; }
    public void setSandboxHintPaymentId(String sandboxHintPaymentId) { this.sandboxHintPaymentId = sandboxHintPaymentId; }
    public String getSandboxHintSignature() { return sandboxHintSignature; }
    public void setSandboxHintSignature(String sandboxHintSignature) { this.sandboxHintSignature = sandboxHintSignature; }
}
