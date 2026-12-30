package com.medipos.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.UUID;

/**
 * Handles secure HMAC-SHA256 payment signature generation & verification
 * compatible with Razorpay-style payment verification workflows.
 */
@Service
public class PaymentService {

    private final String webhookSecret;
    private final boolean sandboxMode;

    public PaymentService(
            @Value("${app.payment.secret:MediPOSQuickMedSandboxSecret2026!}") String webhookSecret,
            @Value("${app.payment.sandbox:true}") boolean sandboxMode) {
        this.webhookSecret = webhookSecret;
        this.sandboxMode = sandboxMode;
    }

    public String createGatewayOrderId() {
        return "payord_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
    }

    public String createRefundReference() {
        return "rfnd_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
    }

    public boolean isSandboxMode() {
        return sandboxMode;
    }

    public String computeSignature(String gatewayOrderId, String gatewayPaymentId) {
        try {
            String payload = gatewayOrderId + "|" + gatewayPaymentId;
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(webhookSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] raw = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(raw);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to compute payment signature", ex);
        }
    }

    public boolean verifySignature(String gatewayOrderId, String gatewayPaymentId, String providedSignature) {
        if (gatewayOrderId == null || gatewayPaymentId == null || providedSignature == null || providedSignature.isBlank()) {
            return false;
        }
        String expected = computeSignature(gatewayOrderId, gatewayPaymentId);
        return MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8),
                providedSignature.trim().toLowerCase().getBytes(StandardCharsets.UTF_8)
        );
    }
}
