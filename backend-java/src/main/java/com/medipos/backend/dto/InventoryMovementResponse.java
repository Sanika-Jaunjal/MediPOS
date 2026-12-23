package com.medipos.backend.dto;

import java.time.LocalDateTime;

public class InventoryMovementResponse {

    private Long id;
    private LocalDateTime date;
    private Long medicineId;
    private String medicineName;
    private String batchNumber;
    private String type;
    private Integer qtyChange;
    private String reason;
    private String performedBy;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public LocalDateTime getDate() { return date; }
    public void setDate(LocalDateTime date) { this.date = date; }

    public Long getMedicineId() { return medicineId; }
    public void setMedicineId(Long medicineId) { this.medicineId = medicineId; }

    public String getMedicineName() { return medicineName; }
    public void setMedicineName(String medicineName) { this.medicineName = medicineName; }

    public String getBatchNumber() { return batchNumber; }
    public void setBatchNumber(String batchNumber) { this.batchNumber = batchNumber; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public Integer getQtyChange() { return qtyChange; }
    public void setQtyChange(Integer qtyChange) { this.qtyChange = qtyChange; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }

    public String getPerformedBy() { return performedBy; }
    public void setPerformedBy(String performedBy) { this.performedBy = performedBy; }
}
