package com.rehearsals.auth.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.security.argon2")
public record Argon2Properties(
        int saltLength,
        int hashLength,
        int parallelism,
        int memory,
        int iterations) {
}
