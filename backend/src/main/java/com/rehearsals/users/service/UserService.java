package com.rehearsals.users.service;

import com.rehearsals.common.error.ApiProblemException;
import com.rehearsals.users.api.UpdateMeRequest;
import com.rehearsals.users.api.UserProfileResponse;
import com.rehearsals.users.domain.User;
import com.rehearsals.users.repository.UserRepository;
import com.rehearsals.users.service.TimezoneImpactProvider.TimezoneImpact;
import java.time.DateTimeException;
import java.time.Instant;
import java.time.ZoneId;
import java.util.Collection;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final TimezoneImpactProvider timezoneImpactProvider;

    public UserService(UserRepository userRepository, TimezoneImpactProvider timezoneImpactProvider) {
        this.userRepository = userRepository;
        this.timezoneImpactProvider = timezoneImpactProvider;
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getMe(UUID userId) {
        User user = findActiveUser(userId);
        return toResponse(user);
    }

    @Transactional
    public UserProfileResponse updateMe(UUID userId, UpdateMeRequest request) {
        User user = findActiveUser(userId);

        String nextDisplayName = null;
        if (request.displayName() != null) {
            String trimmed = request.displayName().trim();
            if (trimmed.isEmpty()) {
                throw new ApiProblemException(
                        HttpStatus.BAD_REQUEST,
                        "invalid-display-name",
                        "Invalid display name",
                        "VALIDATION_ERROR",
                        "displayName must not be blank.");
            }
            nextDisplayName = trimmed;
        }

        String nextTimezone = null;
        if (request.timezone() != null) {
            String trimmedTz = request.timezone().trim();
            validateTimezone(trimmedTz);
            if (!trimmedTz.equals(user.getTimezone())) {
                TimezoneImpact impact = timezoneImpactProvider.getImpact(userId, user.getTimezone(), trimmedTz);
                if (impact.hasAffectedData()
                        && !Boolean.TRUE.equals(request.acknowledgeTimezoneReinterpretation())) {
                    throw new ApiProblemException(
                            HttpStatus.CONFLICT,
                            "timezone-change-not-acknowledged",
                            "Cambio de zona horaria requiere confirmación",
                            "TIMEZONE_CHANGE_NOT_ACKNOWLEDGED",
                            "Timezone change affects existing availability rules or overrides.",
                            Map.of("impact", impact));
                }
            }
            nextTimezone = trimmedTz;
        }

        user.updateProfile(nextDisplayName, nextTimezone, Instant.now());
        return toResponse(user);
    }

    @Transactional(readOnly = true)
    public Map<UUID, UserProfileResponse> getProfiles(Collection<UUID> userIds) {
        return userRepository.findAllByIdInAndDeletedAtIsNull(userIds).stream()
                .collect(Collectors.toMap(User::getId, UserService::toResponse));
    }

    public static void validateTimezone(String timezone) {
        try {
            ZoneId.of(timezone);
        } catch (DateTimeException ex) {
            throw new ApiProblemException(
                    HttpStatus.BAD_REQUEST,
                    "invalid-timezone",
                    "Invalid timezone",
                    "INVALID_TIMEZONE",
                    "Timezone must be a valid IANA ZoneId.");
        }
    }

    public static UserProfileResponse toResponse(User user) {
        return new UserProfileResponse(user.getId(), user.getEmail(), user.getDisplayName(), user.getTimezone());
    }

    private User findActiveUser(UUID userId) {
        return userRepository
                .findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(() -> new ApiProblemException(
                        HttpStatus.NOT_FOUND,
                        "user-not-found",
                        "User not found",
                        "USER_NOT_FOUND",
                        "User not found."));
    }

    /** Acceso a usuarios para el módulo de autenticación (auth no toca el repositorio directamente). */
    @Transactional(readOnly = true)
    public boolean emailExists(String normalizedEmail) {
        return userRepository.existsByEmail(normalizedEmail);
    }

    @Transactional(readOnly = true)
    public Optional<User> findActiveByEmail(String normalizedEmail) {
        return userRepository.findByEmailAndDeletedAtIsNull(normalizedEmail);
    }

    @Transactional(readOnly = true)
    public Optional<User> findActiveById(UUID userId) {
        return userRepository.findByIdAndDeletedAtIsNull(userId);
    }

    /** Crea el usuario. Una carrera sobre el mismo email acaba en el índice único y se devuelve como 409. */
    @Transactional
    public User createUser(String normalizedEmail, String passwordHash, String displayName, String timezone, Instant now) {
        User user = new User(UUID.randomUUID(), normalizedEmail, passwordHash, displayName, timezone, now);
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
        return user;
    }
}
