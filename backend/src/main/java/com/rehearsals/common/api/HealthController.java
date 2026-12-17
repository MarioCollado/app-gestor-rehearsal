package com.rehearsals.common.api;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.Instant;
import java.util.Map;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/health")
@Tag(name = "Health", description = "Infrastructure health check endpoint")
public class HealthController {

    private final JdbcTemplate jdbcTemplate;

    public HealthController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping
    @Operation(summary = "Check API and database connectivity")
    public Map<String, Object> health() {
        String databaseStatus = "DOWN";
        try {
            Integer dbCheck = jdbcTemplate.queryForObject("SELECT 1", Integer.class);
            if (dbCheck != null && dbCheck == 1) {
                databaseStatus = "UP";
            }
        } catch (DataAccessException ex) {
            databaseStatus = "DOWN";
        }
        return Map.of(
                "status", "UP",
                "database", databaseStatus,
                "timestamp", Instant.now().toString()
        );
    }
}
