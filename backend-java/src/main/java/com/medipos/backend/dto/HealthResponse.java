package com.medipos.backend.dto;

import java.time.Instant;

public class HealthResponse {

    private final String service;
    private final String status;
    private final String database;
    private final String databaseStatus;
    private final Instant timestamp;

    public HealthResponse(String service, String status, String database, String databaseStatus) {
        this.service = service;
        this.status = status;
        this.database = database;
        this.databaseStatus = databaseStatus;
        this.timestamp = Instant.now();
    }

    public String getService() { return service; }
    public String getStatus() { return status; }
    public String getDatabase() { return database; }
    public String getDatabaseStatus() { return databaseStatus; }
    public Instant getTimestamp() { return timestamp; }
}
