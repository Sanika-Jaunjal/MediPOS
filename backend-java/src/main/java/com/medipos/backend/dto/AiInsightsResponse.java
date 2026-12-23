package com.medipos.backend.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public class AiInsightsResponse {

    private long totalSkus;
    private BigDecimal expiryRiskValue;
    private long scheduleHCount;
    private long lowStockCount;
    private long expiringSoonCount;
    private long expiredCount;
    private double forecastAccuracy;
    private String projectedGrowthLabel;
    private List<Map<String, Object>> demandForecastSeries;
    private List<Map<String, Object>> reorderRecommendations;
    private List<Map<String, Object>> expiryRiskBatches;

    public long getTotalSkus() { return totalSkus; }
    public void setTotalSkus(long totalSkus) { this.totalSkus = totalSkus; }

    public BigDecimal getExpiryRiskValue() { return expiryRiskValue; }
    public void setExpiryRiskValue(BigDecimal expiryRiskValue) { this.expiryRiskValue = expiryRiskValue; }

    public long getScheduleHCount() { return scheduleHCount; }
    public void setScheduleHCount(long scheduleHCount) { this.scheduleHCount = scheduleHCount; }

    public long getLowStockCount() { return lowStockCount; }
    public void setLowStockCount(long lowStockCount) { this.lowStockCount = lowStockCount; }

    public long getExpiringSoonCount() { return expiringSoonCount; }
    public void setExpiringSoonCount(long expiringSoonCount) { this.expiringSoonCount = expiringSoonCount; }

    public long getExpiredCount() { return expiredCount; }
    public void setExpiredCount(long expiredCount) { this.expiredCount = expiredCount; }

    public double getForecastAccuracy() { return forecastAccuracy; }
    public void setForecastAccuracy(double forecastAccuracy) { this.forecastAccuracy = forecastAccuracy; }

    public String getProjectedGrowthLabel() { return projectedGrowthLabel; }
    public void setProjectedGrowthLabel(String projectedGrowthLabel) { this.projectedGrowthLabel = projectedGrowthLabel; }

    public List<Map<String, Object>> getDemandForecastSeries() { return demandForecastSeries; }
    public void setDemandForecastSeries(List<Map<String, Object>> demandForecastSeries) { this.demandForecastSeries = demandForecastSeries; }

    public List<Map<String, Object>> getReorderRecommendations() { return reorderRecommendations; }
    public void setReorderRecommendations(List<Map<String, Object>> reorderRecommendations) { this.reorderRecommendations = reorderRecommendations; }

    public List<Map<String, Object>> getExpiryRiskBatches() { return expiryRiskBatches; }
    public void setExpiryRiskBatches(List<Map<String, Object>> expiryRiskBatches) { this.expiryRiskBatches = expiryRiskBatches; }
}
