package com.medipos.backend.dto;

import com.medipos.backend.model.Invoice;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public class DashboardSummaryResponse {

    private BigDecimal totalRevenue;
    private long invoiceCount;
    private long medicineCount;
    private long totalUnits;
    private BigDecimal inventoryValue;
    private long lowStockCount;
    private long expiringSoonCount;
    private long expiredCount;
    private long totalAlerts;
    private long supplierCount;
    private long openPurchaseOrders;
    private List<Map<String, Object>> weeklySalesSeries;
    private List<Map<String, Object>> categoryStock;
    private List<MedicineResponse> urgentWatchlist;
    private List<Invoice> recentInvoices;

    public BigDecimal getTotalRevenue() { return totalRevenue; }
    public void setTotalRevenue(BigDecimal totalRevenue) { this.totalRevenue = totalRevenue; }

    public long getInvoiceCount() { return invoiceCount; }
    public void setInvoiceCount(long invoiceCount) { this.invoiceCount = invoiceCount; }

    public long getMedicineCount() { return medicineCount; }
    public void setMedicineCount(long medicineCount) { this.medicineCount = medicineCount; }

    public long getTotalUnits() { return totalUnits; }
    public void setTotalUnits(long totalUnits) { this.totalUnits = totalUnits; }

    public BigDecimal getInventoryValue() { return inventoryValue; }
    public void setInventoryValue(BigDecimal inventoryValue) { this.inventoryValue = inventoryValue; }

    public long getLowStockCount() { return lowStockCount; }
    public void setLowStockCount(long lowStockCount) { this.lowStockCount = lowStockCount; }

    public long getExpiringSoonCount() { return expiringSoonCount; }
    public void setExpiringSoonCount(long expiringSoonCount) { this.expiringSoonCount = expiringSoonCount; }

    public long getExpiredCount() { return expiredCount; }
    public void setExpiredCount(long expiredCount) { this.expiredCount = expiredCount; }

    public long getTotalAlerts() { return totalAlerts; }
    public void setTotalAlerts(long totalAlerts) { this.totalAlerts = totalAlerts; }

    public long getSupplierCount() { return supplierCount; }
    public void setSupplierCount(long supplierCount) { this.supplierCount = supplierCount; }

    public long getOpenPurchaseOrders() { return openPurchaseOrders; }
    public void setOpenPurchaseOrders(long openPurchaseOrders) { this.openPurchaseOrders = openPurchaseOrders; }

    public List<Map<String, Object>> getWeeklySalesSeries() { return weeklySalesSeries; }
    public void setWeeklySalesSeries(List<Map<String, Object>> weeklySalesSeries) { this.weeklySalesSeries = weeklySalesSeries; }

    public List<Map<String, Object>> getCategoryStock() { return categoryStock; }
    public void setCategoryStock(List<Map<String, Object>> categoryStock) { this.categoryStock = categoryStock; }

    public List<MedicineResponse> getUrgentWatchlist() { return urgentWatchlist; }
    public void setUrgentWatchlist(List<MedicineResponse> urgentWatchlist) { this.urgentWatchlist = urgentWatchlist; }

    public List<Invoice> getRecentInvoices() { return recentInvoices; }
    public void setRecentInvoices(List<Invoice> recentInvoices) { this.recentInvoices = recentInvoices; }
}
