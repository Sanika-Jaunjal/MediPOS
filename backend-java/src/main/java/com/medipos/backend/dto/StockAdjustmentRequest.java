package com.medipos.backend.dto;

import jakarta.validation.constraints.NotNull;

public class StockAdjustmentRequest {

    @NotNull(message = "Medicine ID is required")
    private Long medicineId;

    @NotNull(message = "Quantity delta is required")
    private Integer qtyDelta;

    private String type = "ADJUSTMENT";
    private String reason;
    private String performedBy = "Admin";

    public Long getMedicineId() { return medicineId; }
    public void setMedicineId(Long medicineId) { this.medicineId = medicineId; }

    public Integer getQtyDelta() { return qtyDelta; }
    public void setQtyDelta(Integer qtyDelta) { this.qtyDelta = qtyDelta; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }

    public String getPerformedBy() { return performedBy; }
    public void setPerformedBy(String performedBy) { this.performedBy = performedBy; }
}
