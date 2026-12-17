package com.rehearsals.auth.service;

import com.rehearsals.auth.api.AuthResponse;
import com.rehearsals.auth.api.LoginRequest;
import com.rehearsals.auth.api.LogoutRequest;
import com.rehearsals.auth.api.RefreshRequest;
import com.rehearsals.auth.api.RegisterRequest;
import com.rehearsals.auth.domain.RefreshToken;
import com.rehearsals.auth.repository.RefreshTokenRepository;
import com.rehearsals.auth.security.JwtProperties;
import com.rehearsals.auth.security.JwtService;
import com.rehearsals.common.error.ApiProblemException;
import com.rehearsals.users.domain.User;
import com.rehearsals.users.repository.UserRepository;
import com.rehearsals.users.service.UserService;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.UUID;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final JwtProperties jwtProperties;

    public AuthService(
            UserRepository userRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            JwtProperties jwtProperties) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.jwtProperties = jwtProperties;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = normalizeEmail(request.email());
        String trimmedDisplayName = request.displayName().trim();
        if (trimmedDisplayName.isEmpty()) {
            throw new ApiProblemException(
                    HttpStatus.BAD_REQUEST,
                    "invalid-display-name",
                    "Invalid display name",
                    "VALIDATION_ERROR",
                    "displayName must not be blank.");
        }
        String trimmedTimezone = request.timezone().trim();
        UserService.validateTimezone(trimmedTimezone);

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new ApiProblemException(
                    HttpStatus.CONFLICT,
                    "email-already-exists",
                    "Email already registered",
                    "EMAIL_ALREADY_EXISTS",
                    "An account with this email already exists.");
        }

        Instant now = Instant.now();
        User user = new User(
                UUID.randomUUID(),
                normalizedEmail,
                passwordEncoder.encode(request.password()),
                trimmedDisplayName,
                trimmedTimezone,
                now);
        try {
            userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException ex) {
            throw new ApiProblemException(
                    HttpStatus.CONFLICT,
                    "email-already-exists",
                    "Email already registered",
                    "EMAIL_ALREADY_EXISTS",
                    "An account with this email already exists.");
        }

        return issueSession(user, UUID.randomUUID(), now);
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = normalizeEmail(request.email());
        User user = userRepository
                .findByEmailAndDeletedAtIsNull(normalizedEmail)
                .orElseThrow(AuthService::invalidCredentials);

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw invalidCredentials();
        }

        return issueSession(user, UUID.randomUUID(), Instant.now());
    }

    @Transactional(noRollbackFor = ApiProblemException.class)
    public AuthResponse refresh(RefreshRequest request) {
        String tokenHash = sha256Hex(request.refreshToken());
        RefreshToken existing = refreshTokenRepository
                .findByTokenHash(tokenHash)
                .orElseThrow(() -> new ApiProblemException(
                        HttpStatus.UNAUTHORIZED,
                        "invalid-refresh-token",
                        "Invalid refresh token",
                        "INVALID_REFRESH_TOKEN",
                        "Refresh token is invalid."));

        Instant now = Instant.now();
        if (existing.isUsedOrRevoked()) {
            refreshTokenRepository.revokeFamily(existing.getFamilyId(), now);
            throw new ApiProblemException(
                    HttpStatus.UNAUTHORIZED,
                    "refresh-token-reused",
                    "Refresh token reused",
                    "REFRESH_TOKEN_REUSED",
                    "Refresh token reuse detected. Session family has been revoked.");
        }

        if (existing.getExpiresAt().isBefore(now)) {
            throw new ApiProblemException(
                    HttpStatus.UNAUTHORIZED,
                    "refresh-token-expired",
                    "Refresh token expired",
                    "REFRESH_TOKEN_EXPIRED",
                    "Refresh token has expired.");
        }

        User user = userRepository
                .findByIdAndDeletedAtIsNull(existing.getUserId())
                .orElseThrow(AuthService::invalidCredentials);

        String newRawRefreshToken = generateOpaqueToken();
        UUID newTokenId = UUID.randomUUID();
        int rotated = refreshTokenRepository.markRotatedIfActive(existing.getId(), newTokenId, now);
        if (rotated == 0) {
            refreshTokenRepository.revokeFamily(existing.getFamilyId(), now);
            throw new ApiProblemException(
                    HttpStatus.UNAUTHORIZED,
                    "refresh-token-reused",
                    "Refresh token reused",
                    "REFRESH_TOKEN_REUSED",
                    "Refresh token reuse detected. Session family has been revoked.");
        }

        RefreshToken nextToken = new RefreshToken(
                newTokenId,
                user.getId(),
                existing.getFamilyId(),
                sha256Hex(newRawRefreshToken),
                now.plus(jwtProperties.refreshTokenExpirationDays(), ChronoUnit.DAYS),
                now);
        refreshTokenRepository.save(nextToken);

        String accessToken = jwtService.generateAccessToken(user.getId(), user.getEmail());
        return new AuthResponse(
                accessToken,
                newRawRefreshToken,
                jwtService.getAccessTokenExpirationSeconds(),
                UserService.toResponse(user));
    }

    @Transactional
    public void logout(UUID userId, LogoutRequest request) {
        String tokenHash = sha256Hex(request.refreshToken());
        RefreshToken existing = refreshTokenRepository
                .findByTokenHash(tokenHash)
                .orElseThrow(() -> new ApiProblemException(
                        HttpStatus.UNAUTHORIZED,
                        "invalid-refresh-token",
                        "Invalid refresh token",
                        "INVALID_REFRESH_TOKEN",
                        "Refresh token is invalid."));

        if (!existing.getUserId().equals(userId)) {
            throw new ApiProblemException(
                    HttpStatus.FORBIDDEN,
                    "forbidden-refresh-token",
                    "Forbidden",
                    "FORBIDDEN",
                    "Refresh token does not belong to the authenticated user.");
        }

        refreshTokenRepository.revokeFamily(existing.getFamilyId(), Instant.now());
    }

    private AuthResponse issueSession(User user, UUID familyId, Instant now) {
        String rawRefreshToken = generateOpaqueToken();
        RefreshToken refreshToken = new RefreshToken(
                UUID.randomUUID(),
                user.getId(),
                familyId,
                sha256Hex(rawRefreshToken),
                now.plus(jwtProperties.refreshTokenExpirationDays(), ChronoUnit.DAYS),
                now);
        refreshTokenRepository.save(refreshToken);

        String accessToken = jwtService.generateAccessToken(user.getId(), user.getEmail());
        return new AuthResponse(
                accessToken,
                rawRefreshToken,
                jwtService.getAccessTokenExpirationSeconds(),
                UserService.toResponse(user));
    }

    private static ApiProblemException invalidCredentials() {
        return new ApiProblemException(
                HttpStatus.UNAUTHORIZED,
                "invalid-credentials",
                "Invalid credentials",
                "INVALID_CREDENTIALS",
                "Email or password is incorrect.");
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static String generateOpaqueToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    static String sha256Hex(String rawToken) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashed = digest.digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashed);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 algorithm unavailable", ex);
        }
    }
}
