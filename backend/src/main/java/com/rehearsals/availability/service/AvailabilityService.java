package com.rehearsals.availability.service;

import com.rehearsals.availability.api.AvailabilityRequest;
import com.rehearsals.availability.api.DayAvailabilityResponse;
import com.rehearsals.availability.api.IntervalDto;
import com.rehearsals.availability.domain.AvailabilityCore;
import com.rehearsals.availability.domain.AvailabilityCore.MinuteInterval;
import com.rehearsals.availability.domain.AvailabilityInterval;
import com.rehearsals.availability.domain.AvailabilityMode;
import com.rehearsals.availability.domain.AvailabilityOverride;
import com.rehearsals.availability.domain.AvailabilityRule;
import com.rehearsals.availability.repository.AvailabilityOverrideRepository;
import com.rehearsals.availability.repository.AvailabilityRuleRepository;
import com.rehearsals.common.error.ApiProblemException;
import com.rehearsals.users.service.UserService;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AvailabilityService {

    private static final int MAX_RANGE_DAYS = 366;

    private final AvailabilityRuleRepository ruleRepository;
    private final AvailabilityOverrideRepository overrideRepository;
    private final UserService userService;

    public AvailabilityService(
            AvailabilityRuleRepository ruleRepository,
            AvailabilityOverrideRepository overrideRepository,
            UserService userService) {
        this.ruleRepository = ruleRepository;
        this.overrideRepository = overrideRepository;
        this.userService = userService;
    }

    @Transactional(readOnly = true)
    public List<DayAvailabilityResponse> listRules(UUID userId) {
        return ruleRepository.findByUserIdOrderByDayOfWeekAsc(userId).stream()
                .map(rule -> new DayAvailabilityResponse(
                        rule.getDayOfWeek(), null, rule.getMode(), toDtos(rule.getIntervals())))
                .toList();
    }

    @Transactional
    public DayAvailabilityResponse putRule(UUID userId, int dayOfWeek, AvailabilityRequest request) {
        if (dayOfWeek < 1 || dayOfWeek > 7) {
            throw new ApiProblemException(HttpStatus.BAD_REQUEST, "invalid-day-of-week",
                    "Invalid day of week", "INVALID_DAY_OF_WEEK",
                    "dayOfWeek must be between 1 (Monday) and 7 (Sunday).");
        }
        List<MinuteInterval> spans = normalizeOrThrow(request);
        Instant now = Instant.now();

        AvailabilityRule rule = ruleRepository.findByUserIdAndDayOfWeek(userId, (short) dayOfWeek)
                .orElseGet(() -> new AvailabilityRule(UUID.randomUUID(), userId, dayOfWeek, now));
        rule.replace(request.mode(), spans, now);
        ruleRepository.save(rule);
        return new DayAvailabilityResponse(dayOfWeek, null, rule.getMode(), toDtos(rule.getIntervals()));
    }

    @Transactional(readOnly = true)
    public List<DayAvailabilityResponse> listOverrides(UUID userId, LocalDate from, LocalDate to) {
        if (to.isBefore(from) || Duration.between(from.atStartOfDay(), to.atStartOfDay()).toDays() > MAX_RANGE_DAYS) {
            throw new ApiProblemException(HttpStatus.BAD_REQUEST, "invalid-range",
                    "Invalid date range", "INVALID_RANGE", "The range must be ordered and at most 366 days long.");
        }
        return overrideRepository.findByUserIdAndDateBetweenOrderByDateAsc(userId, from, to).stream()
                .map(override -> new DayAvailabilityResponse(
                        null, override.getDate(), override.getMode(), toDtos(override.getIntervals())))
                .toList();
    }

    @Transactional
    public DayAvailabilityResponse putOverride(UUID userId, LocalDate date, AvailabilityRequest request) {
        requireNotPast(userId, date);
        List<MinuteInterval> spans = normalizeOrThrow(request);
        Instant now = Instant.now();

        AvailabilityOverride override = overrideRepository.findByUserIdAndDate(userId, date)
                .orElseGet(() -> new AvailabilityOverride(UUID.randomUUID(), userId, date, now));
        override.replace(request.mode(), spans, now);
        overrideRepository.save(override);
        return new DayAvailabilityResponse(null, date, override.getMode(), toDtos(override.getIntervals()));
    }

    @Transactional
    public void deleteOverride(UUID userId, LocalDate date) {
        requireNotPast(userId, date);
        overrideRepository.findByUserIdAndDate(userId, date).ifPresent(overrideRepository::delete);
    }

    /**
     * Las excepciones solo se crean o cambian para hoy o fechas futuras, en la zona
     * del usuario.
     */
    private void requireNotPast(UUID userId, LocalDate date) {
        LocalDate today = LocalDate.now(zoneOf(userId));
        if (date.isBefore(today)) {
            throw new ApiProblemException(HttpStatus.BAD_REQUEST, "date-in-past",
                    "Date in the past", "DATE_IN_PAST", "Availability overrides cannot be changed for past dates.");
        }
    }

    private ZoneId zoneOf(UUID userId) {
        return ZoneId.of(userService.getMe(userId).timezone());
    }

    private List<MinuteInterval> normalizeOrThrow(AvailabilityRequest request) {
        List<MinuteInterval> input = request.intervals() == null
                ? List.of()
                : request.intervals().stream()
                        .map(dto -> new MinuteInterval(dto.startMinute(), dto.endMinute()))
                        .toList();
        try {
            return AvailabilityCore.normalize(request.mode(), input);
        } catch (IllegalArgumentException ex) {
            String code = ex.getMessage();
            throw new ApiProblemException(HttpStatus.BAD_REQUEST, code.toLowerCase().replace('_', '-'),
                    "Invalid availability", code, messageFor(code));
        }
    }

    private static String messageFor(String code) {
        return switch (code) {
            case "INTERVALS_NOT_ALLOWED" -> "Solo el modo INTERVALS admite intervalos.";
            case "INTERVALS_REQUIRED" -> "El modo INTERVALS requiere al menos un intervalo.";
            case "INVALID_INTERVAL" -> "Cada intervalo debe cumplir 0 <= inicio < fin <= 1440 y ser múltiplo de 15.";
            case "OVERLAPPING_INTERVALS" -> "Los intervalos no pueden solaparse.";
            default -> "Disponibilidad no válida.";
        };
    }

    private static List<IntervalDto> toDtos(List<AvailabilityInterval> intervals) {
        return intervals.stream()
                .sorted(Comparator.comparingInt(AvailabilityInterval::getStartMinute))
                .map(interval -> new IntervalDto(interval.getStartMinute(), interval.getEndMinute()))
                .toList();
    }
}
