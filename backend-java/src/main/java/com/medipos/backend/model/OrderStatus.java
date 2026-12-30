package com.medipos.backend.model;

public enum OrderStatus {
    // Phase 6 canonical pipeline
    PENDING,
    ACCEPTED,
    PRESCRIPTION_VERIFIED,
    PREPARING,
    READY_FOR_PICKUP,
    ASSIGNED_FOR_DELIVERY,
    PICKED_UP,
    OUT_FOR_DELIVERY,
    DELIVERED,
    CANCELLED,
    REJECTED,

    // Legacy Phase 3 compatibility aliases
    PLACED,
    PRESCRIPTION_REVIEW,
    CONFIRMED,
    PACKED
}
