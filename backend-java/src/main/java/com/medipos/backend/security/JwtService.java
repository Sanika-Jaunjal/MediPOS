package com.medipos.backend.security;

import com.medipos.backend.model.Customer;
import com.medipos.backend.model.DeliveryPartner;
import com.medipos.backend.model.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Service
public class JwtService {

    private final SecretKey signingKey;
    private final long expirationMs;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration-ms:86400000}") long expirationMs) {
        this.signingKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationMs = expirationMs;
    }

    public String generateToken(User user) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + expirationMs);
        var builder = Jwts.builder()
                .subject(user.getEmail())
                .claim("userId", user.getId())
                .claim("fullName", user.getFullName())
                .claim("role", user.getRole())
                .claim("userType", "STAFF")
                .issuedAt(now)
                .expiration(expiry);
        if (user.getPharmacy() != null) {
            builder.claim("pharmacyId", user.getPharmacy().getId());
            builder.claim("pharmacyCode", user.getPharmacy().getPharmacyCode());
        }
        return builder.signWith(signingKey).compact();
    }

    public String generateCustomerToken(Customer customer) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + expirationMs);
        return Jwts.builder()
                .subject(customer.getEmail())
                .claim("userId", customer.getId())
                .claim("fullName", customer.getFullName())
                .claim("role", "CUSTOMER")
                .claim("userType", "CUSTOMER")
                .issuedAt(now)
                .expiration(expiry)
                .signWith(signingKey)
                .compact();
    }

    public String generateDeliveryPartnerToken(DeliveryPartner partner) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + expirationMs);
        return Jwts.builder()
                .subject(partner.getEmail())
                .claim("userId", partner.getId())
                .claim("fullName", partner.getFullName())
                .claim("role", "DELIVERY_PARTNER")
                .claim("userType", "DELIVERY_PARTNER")
                .issuedAt(now)
                .expiration(expiry)
                .signWith(signingKey)
                .compact();
    }

    public Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public boolean isTokenValid(String token) {
        try {
            Claims claims = parseClaims(token);
            return claims.getExpiration() != null && claims.getExpiration().after(new Date());
        } catch (Exception ex) {
            return false;
        }
    }

    public String extractEmail(String token) {
        return parseClaims(token).getSubject();
    }

    public String extractRole(String token) {
        Object role = parseClaims(token).get("role");
        return role != null ? role.toString() : null;
    }
}
