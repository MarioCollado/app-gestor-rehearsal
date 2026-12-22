package com.rehearsals.auth.service;

import com.rehearsals.auth.domain.PasswordReset;
import com.rehearsals.auth.repository.PasswordResetRepository;
import com.rehearsals.auth.repository.RefreshTokenRepository;
import com.rehearsals.common.error.ApiProblemException;
import com.rehearsals.users.domain.User;
import com.rehearsals.users.repository.UserRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PasswordResetService {

    static final Duration TTL = Duration.ofMinutes(15);
    static final int MAX_ATTEMPTS = 5;

    private final UserRepository users;
    private final PasswordResetRepository resets;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordEncoder passwordEncoder;
    private final PasswordResetMailer mailer;
    private final SecureRandom random = new SecureRandom();

    public PasswordResetService(
            UserRepository users,
            PasswordResetRepository resets,
            RefreshTokenRepository refreshTokens,
            PasswordEncoder passwordEncoder,
            PasswordResetMailer mailer) {
        this.users = users;
        this.resets = resets;
        this.refreshTokens = refreshTokens;
        this.passwordEncoder = passwordEncoder;
        this.mailer = mailer;
    }

    /** Siempre responde igual, exista o no la cuenta, para no revelar qué correos están registrados. */
    @Transactional
    public void request(String email) {
        Optional<User> user = users.findByEmailAndDeletedAtIsNull(normalize(email));
        if (user.isEmpty()) {
            return;
        }
        Instant now = Instant.now();
        resets.invalidateActive(user.get().getId(), now);
        String code = String.format("%06d", random.nextInt(1_000_000));
        resets.save(new PasswordReset(UUID.randomUUID(), user.get().getId(), sha256(code), now.plus(TTL), now));
        mailer.send(user.get().getEmail(), code);
    }

    @Transactional(noRollbackFor = ApiProblemException.class)
    public void confirm(String email, String code, String newPassword) {
        Instant now = Instant.now();
        User user = users.findByEmailAndDeletedAtIsNull(normalize(email)).orElseThrow(PasswordResetService::invalidCode);
        PasswordReset reset = resets.findFirstByUserIdAndUsedAtIsNullOrderByCreatedAtDesc(user.getId())
                .orElseThrow(PasswordResetService::invalidCode);
        if (reset.getExpiresAt().isBefore(now) || reset.getAttempts() >= MAX_ATTEMPTS) {
            throw invalidCode();
        }
        boolean matches = MessageDigest.isEqual(
                sha256(code).getBytes(StandardCharsets.UTF_8),
                reset.getCodeHash().getBytes(StandardCharsets.UTF_8));
        if (!matches) {
            reset.registerAttempt();
            throw invalidCode();
        }
        reset.markUsed(now);
        user.changePassword(passwordEncoder.encode(newPassword), now);
        refreshTokens.revokeAllForUser(user.getId(), now);
    }

    private static ApiProblemException invalidCode() {
        return new ApiProblemException(
                HttpStatus.BAD_REQUEST, "reset-code-invalid", "Invalid code",
                "RESET_CODE_INVALID", "El código no es válido o ha caducado.");
    }

    private static String normalize(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    static String sha256(String value) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 not available", ex);
        }
    }
}
