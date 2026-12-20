package com.rehearsals.auth.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.security.SignatureException;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class JwtServiceTest {

    private static final String SECRET = "unit-test-jwt-secret-key-at-least-32-bytes-long";

    @Test
    void generateAndValidateAccessToken() {
        Clock clock = Clock.fixed(Instant.parse("2027-01-10T10:00:00Z"), ZoneOffset.UTC);
        JwtService jwtService = new JwtService(new JwtProperties(SECRET, 900, 30), clock);

        UUID userId = UUID.randomUUID();
        String token = jwtService.generateAccessToken(userId, "mario@example.com");

        AuthenticatedUser parsed = jwtService.parseAndValidate(token);
        assertThat(parsed.userId()).isEqualTo(userId);
        assertThat(parsed.email()).isEqualTo("mario@example.com");
    }

    @Test
    void expiredTokenIsRejected() {
        Instant issuedAt = Instant.parse("2027-01-10T10:00:00Z");
        JwtService issuer = new JwtService(
                new JwtProperties(SECRET, 900, 30),
                Clock.fixed(issuedAt, ZoneOffset.UTC));
        JwtService verifier = new JwtService(
                new JwtProperties(SECRET, 900, 30),
                Clock.fixed(issuedAt.plusSeconds(901), ZoneOffset.UTC));

        String token = issuer.generateAccessToken(UUID.randomUUID(), "mario@example.com");

        assertThatThrownBy(() -> verifier.parseAndValidate(token))
                .isInstanceOf(ExpiredJwtException.class);
    }

    @Test
    void tokenSignedWithDifferentSecretIsRejected() {
        Clock clock = Clock.fixed(Instant.parse("2027-01-10T10:00:00Z"), ZoneOffset.UTC);
        JwtService issuer = new JwtService(new JwtProperties(SECRET, 900, 30), clock);
        JwtService otherVerifier = new JwtService(
                new JwtProperties("another-different-secret-key-at-least-32-bytes", 900, 30),
                clock);

        String token = issuer.generateAccessToken(UUID.randomUUID(), "mario@example.com");

        assertThatThrownBy(() -> otherVerifier.parseAndValidate(token))
                .isInstanceOf(SignatureException.class);
    }

    @Test
    void shortSecretThrowsOnStartup() {
        assertThatThrownBy(() -> new JwtService(new JwtProperties("too-short", 900, 30)))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void accessTokenIsSignedWithHs256() {
        Clock clock = Clock.fixed(Instant.parse("2027-01-10T10:00:00Z"), ZoneOffset.UTC);
        JwtService jwtService = new JwtService(new JwtProperties(SECRET, 900, 30), clock);

        String token = jwtService.generateAccessToken(UUID.randomUUID(), "mario@example.com");

        String header = new String(Base64.getUrlDecoder().decode(token.split("\\.")[0]), StandardCharsets.UTF_8);
        assertThat(header).contains("\"alg\":\"HS256\"");
    }
}
