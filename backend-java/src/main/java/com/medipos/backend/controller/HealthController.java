package com.medipos.backend.controller;

import com.medipos.backend.dto.ApiResponse;
import com.medipos.backend.dto.HealthResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/health")
public class HealthController {

    private final JdbcTemplate jdbcTemplate;

    public HealthController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<HealthResponse>> checkHealth() {
        try {
            jdbcTemplate.queryForObject("SELECT 1", Integer.class);
            HealthResponse data = new HealthResponse(
                    "medipos-backend",
                    "UP",
                    "medipos_db (MySQL)",
                    "CONNECTED"
            );
            return ResponseEntity.ok(ApiResponse.ok("Backend and MySQL are healthy", data));
        } catch (Exception ex) {
            HealthResponse data = new HealthResponse(
                    "medipos-backend",
                    "DEGRADED",
                    "medipos_db (MySQL)",
                    "DISCONNECTED: " + ex.getMessage()
            );
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(ApiResponse.fail("MySQL connection failed", data));
        }
    }
}
