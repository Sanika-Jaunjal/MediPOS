package com.medipos.backend.dto;

import java.util.List;

public class MedicineDiscoveryResponse {

    private PageResponse<CustomerMedicineResponse> results;
    private List<CustomerMedicineResponse> alternatives;
    private double maxRadiusKm;
    private int requestedQty;
    private String message;

    public PageResponse<CustomerMedicineResponse> getResults() { return results; }
    public void setResults(PageResponse<CustomerMedicineResponse> results) { this.results = results; }

    public List<CustomerMedicineResponse> getAlternatives() { return alternatives; }
    public void setAlternatives(List<CustomerMedicineResponse> alternatives) { this.alternatives = alternatives; }

    public double getMaxRadiusKm() { return maxRadiusKm; }
    public void setMaxRadiusKm(double maxRadiusKm) { this.maxRadiusKm = maxRadiusKm; }

    public int getRequestedQty() { return requestedQty; }
    public void setRequestedQty(int requestedQty) { this.requestedQty = requestedQty; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
}
