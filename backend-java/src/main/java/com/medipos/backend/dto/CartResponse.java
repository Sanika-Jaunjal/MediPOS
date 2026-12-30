package com.medipos.backend.dto;

import java.math.BigDecimal;
import java.util.List;

public class CartResponse {

    public static class Item {
        private Long itemId;
        private Long medicineId;
        private String name;
        private String genericName;
        private String packSize;
        private String schedule;
        private boolean requiresPrescription;
        private BigDecimal unitMrp;
        private Integer gstRate;
        private int quantity;
        private int availableStock;
        private BigDecimal lineTotal;

        public Long getItemId() { return itemId; }
        public void setItemId(Long itemId) { this.itemId = itemId; }

        public Long getMedicineId() { return medicineId; }
        public void setMedicineId(Long medicineId) { this.medicineId = medicineId; }

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }

        public String getGenericName() { return genericName; }
        public void setGenericName(String genericName) { this.genericName = genericName; }

        public String getPackSize() { return packSize; }
        public void setPackSize(String packSize) { this.packSize = packSize; }

        public String getSchedule() { return schedule; }
        public void setSchedule(String schedule) { this.schedule = schedule; }

        public boolean isRequiresPrescription() { return requiresPrescription; }
        public void setRequiresPrescription(boolean requiresPrescription) { this.requiresPrescription = requiresPrescription; }

        public BigDecimal getUnitMrp() { return unitMrp; }
        public void setUnitMrp(BigDecimal unitMrp) { this.unitMrp = unitMrp; }

        public Integer getGstRate() { return gstRate; }
        public void setGstRate(Integer gstRate) { this.gstRate = gstRate; }

        public int getQuantity() { return quantity; }
        public void setQuantity(int quantity) { this.quantity = quantity; }

        public int getAvailableStock() { return availableStock; }
        public void setAvailableStock(int availableStock) { this.availableStock = availableStock; }

        public BigDecimal getLineTotal() { return lineTotal; }
        public void setLineTotal(BigDecimal lineTotal) { this.lineTotal = lineTotal; }
    }

    private Long pharmacyId;
    private String pharmacyName;
    private String pharmacyCode;
    private String pharmacyAddress;
    private List<Item> items;
    private int totalItems;
    private boolean requiresPrescription;
    private BigDecimal subtotal;
    private BigDecimal gstAmount;
    private BigDecimal deliveryFee;
    private BigDecimal totalAmount;

    public Long getPharmacyId() { return pharmacyId; }
    public void setPharmacyId(Long pharmacyId) { this.pharmacyId = pharmacyId; }

    public String getPharmacyName() { return pharmacyName; }
    public void setPharmacyName(String pharmacyName) { this.pharmacyName = pharmacyName; }

    public String getPharmacyCode() { return pharmacyCode; }
    public void setPharmacyCode(String pharmacyCode) { this.pharmacyCode = pharmacyCode; }

    public String getPharmacyAddress() { return pharmacyAddress; }
    public void setPharmacyAddress(String pharmacyAddress) { this.pharmacyAddress = pharmacyAddress; }

    public List<Item> getItems() { return items; }
    public void setItems(List<Item> items) { this.items = items; }

    public int getTotalItems() { return totalItems; }
    public void setTotalItems(int totalItems) { this.totalItems = totalItems; }

    public boolean isRequiresPrescription() { return requiresPrescription; }
    public void setRequiresPrescription(boolean requiresPrescription) { this.requiresPrescription = requiresPrescription; }

    public BigDecimal getSubtotal() { return subtotal; }
    public void setSubtotal(BigDecimal subtotal) { this.subtotal = subtotal; }

    public BigDecimal getGstAmount() { return gstAmount; }
    public void setGstAmount(BigDecimal gstAmount) { this.gstAmount = gstAmount; }

    public BigDecimal getDeliveryFee() { return deliveryFee; }
    public void setDeliveryFee(BigDecimal deliveryFee) { this.deliveryFee = deliveryFee; }

    public BigDecimal getTotalAmount() { return totalAmount; }
    public void setTotalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount; }
}
