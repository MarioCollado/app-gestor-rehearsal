package com.rehearsals.availability.service;

import com.rehearsals.availability.api.MatchDtos.ConflictDto;
import com.rehearsals.availability.api.MatchDtos.DeclarationDto;
import com.rehearsals.availability.api.MatchDtos.FullGroupMatchDto;
import com.rehearsals.availability.api.MatchDtos.MatchDayResponse;
import com.rehearsals.availability.api.MatchDtos.PersonalDayDto;
import com.rehearsals.availability.api.MatchDtos.MissingMemberDto;
import com.rehearsals.availability.api.MatchDtos.SpanDto;
import com.rehearsals.availability.domain.AvailabilityCore;
import com.rehearsals.availability.domain.AvailabilityCore.MinuteInterval;
import com.rehearsals.availability.domain.AvailabilityCore.Span;
import com.rehearsals.availability.domain.AvailabilityInterval;
import com.rehearsals.availability.domain.AvailabilityMode;
import com.rehearsals.availability.domain.AvailabilityOverride;
import com.rehearsals.availability.domain.AvailabilityRule;
import com.rehearsals.availability.repository.AvailabilityOverrideRepository;
import com.rehearsals.availability.repository.AvailabilityRuleRepository;
import com.rehearsals.bands.api.BandResponse;
import com.rehearsals.bands.domain.Band;
import com.rehearsals.bands.domain.BandMember;
import com.rehearsals.bands.repository.BandRepository;
import com.rehearsals.bands.domain.MembershipStatus;
import com.rehearsals.bands.repository.BandMemberRepository;
import com.rehearsals.bands.service.BandService;
import com.rehearsals.common.error.ApiProblemException;
import com.rehearsals.rehearsals.domain.ParticipantResponse;
import com.rehearsals.rehearsals.domain.RehearsalStatus;
import com.rehearsals.rehearsals.repository.RehearsalResponseRepository;
import com.rehearsals.users.api.UserProfileResponse;
import com.rehearsals.users.service.UserService;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MatchService {

    private static final int MAX_RANGE_DAYS = 90;

    private final BandService bandService;
    private final BandMemberRepository memberRepository;
    private final UserService userService;
    private final AvailabilityRuleRepository ruleRepository;
    private final AvailabilityOverrideRepository overrideRepository;
    private final RehearsalResponseRepository rehearsalResponses;
    private final BandRepository bandRepository;

    public MatchService(
            BandService bandService,
            BandMemberRepository memberRepository,
            UserService userService,
            AvailabilityRuleRepository ruleRepository,
            AvailabilityOverrideRepository overrideRepository,
            RehearsalResponseRepository rehearsalResponses,
            BandRepository bandRepository) {
        this.rehearsalResponses = rehearsalResponses;
        this.bandRepository = bandRepository;
        this.bandService = bandService;
        this.memberRepository = memberRepository;
        this.userService = userService;
        this.ruleRepository = ruleRepository;
        this.overrideRepository = overrideRepository;
    }

    @Transactional(readOnly = true)
    public List<MatchDayResponse> matches(UUID bandId, UUID requesterId, LocalDate from, LocalDate to) {
        BandResponse band = bandService.get(bandId, requesterId);
        ZoneId groupZone = ZoneId.of(band.timezone());
        LocalDate today = LocalDate.now(groupZone);

        if (from.isBefore(today)) {
            throw new ApiProblemException(HttpStatus.BAD_REQUEST, "date-in-past", "Date in the past",
                    "DATE_IN_PAST", "The range cannot start before today in the band's timezone.");
        }
        if (to.isBefore(from) || Duration.between(from.atStartOfDay(), to.atStartOfDay()).toDays() >= MAX_RANGE_DAYS) {
            throw new ApiProblemException(HttpStatus.BAD_REQUEST, "invalid-range", "Invalid date range",
                    "INVALID_RANGE", "The range must be ordered and at most 90 days long.");
        }

        List<BandMember> members = memberRepository.findByBandIdAndStatusOrderByJoinedAtAsc(
                bandId, MembershipStatus.ACTIVE);
        List<UUID> ids = members.stream().map(BandMember::getUserId).toList();
        Map<UUID, UserProfileResponse> profiles = userService.getProfiles(ids);

        // Margen de un día a cada lado: un día local de un miembro puede caer fuera del rango en su zona.
        LocalDate windowFrom = from.minusDays(1);
        LocalDate windowTo = to.plusDays(1);

        Map<UUID, Map<Integer, AvailabilityRule>> rules = ruleRepository.findByUserIdIn(ids).stream()
                .collect(Collectors.groupingBy(AvailabilityRule::getUserId,
                        Collectors.toMap(AvailabilityRule::getDayOfWeek, Function.identity())));
        Map<UUID, Map<LocalDate, AvailabilityOverride>> overrides = overrideRepository
                .findByUserIdInAndDateBetween(ids, windowFrom, windowTo).stream()
                .collect(Collectors.groupingBy(AvailabilityOverride::getUserId,
                        Collectors.toMap(AvailabilityOverride::getDate, Function.identity())));

        // Lo ya agendado en cualquiera de sus grupos ocupa tiempo: se resta de su disponibilidad.
        Instant busyFrom = windowFrom.atStartOfDay(groupZone).toInstant();
        Instant busyTo = windowTo.plusDays(1).atStartOfDay(groupZone).toInstant();

        List<MemberAvailability> memberData = new ArrayList<>();
        List<YieldedBusy> yielded = new ArrayList<>();
        for (BandMember member : members) {
            UUID userId = member.getUserId();
            UserProfileResponse profile = profiles.get(userId);
            ZoneId zone = profile == null ? groupZone : ZoneId.of(profile.timezone());
            String name = profile == null ? "Usuario" : profile.displayName();
            MemberAvailability raw = availabilityOf(userId, name, zone, windowFrom, windowTo,
                    rules.getOrDefault(userId, Map.of()), overrides.getOrDefault(userId, Map.of()));
            List<Span> free = subtract(
                    raw.spans(), busySpans(userId, bandId, member.getPriority(), busyFrom, busyTo));
            memberData.add(new MemberAvailability(userId, name, raw.declared(), free));
            if (raw.declared()) {
                yieldedBusy(userId, name, bandId, member.getPriority(), busyFrom, busyTo).forEach(yielded::add);
            }
        }

        boolean complete = memberData.stream().allMatch(MemberAvailability::declared);

        // Intersección solo entre quienes han declarado. Un UNAVAILABLE declarado vacía la intersección.
        List<Span> common = null;
        for (MemberAvailability data : memberData) {
            if (!data.declared()) {
                continue;
            }
            common = common == null ? data.spans() : AvailabilityCore.intersect(common, data.spans());
        }
        if (common == null) {
            common = List.of();
        }

        Instant windowStart = from.atStartOfDay(groupZone).toInstant();
        Instant windowEnd = to.plusDays(1).atStartOfDay(groupZone).toInstant();
        int minMinutes = band.minRehearsalMinutes();
        List<Span> usable = common.stream()
                .map(span -> new Span(
                        span.start().isBefore(windowStart) ? windowStart : span.start(),
                        span.end().isAfter(windowEnd) ? windowEnd : span.end()))
                .filter(span -> span.end().isAfter(span.start())
                        && Duration.between(span.start(), span.end()).toMinutes() >= minMinutes)
                .toList();

        List<MissingMemberDto> missing = memberData.stream()
                .filter(data -> !data.declared())
                .map(data -> new MissingMemberDto(data.userId(), data.displayName()))
                .toList();

        Map<UUID, String> bandNames = yielded.isEmpty() ? Map.of() : bandRepository
                .findAllByIdInAndDeletedAtIsNull(yielded.stream().map(YieldedBusy::bandId).collect(Collectors.toSet()))
                .stream()
                .collect(Collectors.toMap(Band::getId, Band::getName));

        List<MatchDayResponse> days = new ArrayList<>();
        for (LocalDate day = from; !day.isAfter(to); day = day.plusDays(1)) {
            Instant dayStart = day.atStartOfDay(groupZone).toInstant();
            Instant dayEnd = day.plusDays(1).atStartOfDay(groupZone).toInstant();
            List<ConflictDto> dayConflicts = yielded.stream()
                    .filter(item -> !item.span().start().isBefore(dayStart) && item.span().start().isBefore(dayEnd))
                    .map(item -> new ConflictDto(item.userId(), item.displayName(),
                            bandNames.getOrDefault(item.bandId(), "Otro grupo"),
                            item.span().start(), item.span().end()))
                    .toList();
            // Cada franja se asigna al día de la zona del grupo en el que empieza.
            List<SpanDto> daySpans = usable.stream()
                    .filter(span -> !span.start().isBefore(dayStart) && span.start().isBefore(dayEnd))
                    .map(span -> new SpanDto(span.start(), span.end()))
                    .toList();
            days.add(new MatchDayResponse(
                    day,
                    new DeclarationDto(complete, missing),
                    daySpans,
                    new FullGroupMatchDto(complete && !daySpans.isEmpty(), complete ? daySpans : List.of()),
                    dayConflicts));
        }
        return days;
    }

    private static MemberAvailability availabilityOf(
            UUID userId,
            String name,
            ZoneId zone,
            LocalDate windowFrom,
            LocalDate windowTo,
            Map<Integer, AvailabilityRule> userRules,
            Map<LocalDate, AvailabilityOverride> userOverrides) {
        boolean declared = false;
        List<Span> spans = new ArrayList<>();
        for (LocalDate day = windowFrom; !day.isAfter(windowTo); day = day.plusDays(1)) {
            // Resolución: excepción > regla semanal > UNKNOWN (sin fila, no declarado).
            AvailabilityMode mode;
            List<AvailabilityInterval> stored;
            AvailabilityOverride override = userOverrides.get(day);
            if (override != null) {
                mode = override.getMode();
                stored = override.getIntervals();
            } else {
                AvailabilityRule rule = userRules.get(day.getDayOfWeek().getValue());
                if (rule == null) {
                    continue;
                }
                mode = rule.getMode();
                stored = rule.getIntervals();
            }
            declared = true;

            List<MinuteInterval> effective = switch (mode) {
                case ALL_DAY -> List.of(new MinuteInterval(0, AvailabilityCore.MINUTES_PER_DAY));
                case INTERVALS -> stored.stream()
                        .map(interval -> new MinuteInterval(interval.getStartMinute(), interval.getEndMinute()))
                        .toList();
                case UNAVAILABLE -> List.of();
            };
            for (MinuteInterval interval : effective) {
                AvailabilityCore.toSpan(day, interval, zone).ifPresent(spans::add);
            }
        }
        return new MemberAvailability(userId, name, declared, AvailabilityCore.merge(spans));
    }

    /**
     * Ensayos que ocupan a la persona al agendar en {@code bandId} con prioridad {@code priority}.
     * Un ensayo de otro grupo solo ocupa si ese grupo es igual o más prioritario; si es menos prioritario,
     * la persona prioriza este grupo. Se ignoran los que ha rechazado.
     */
    private List<Span> busySpans(UUID userId, UUID bandId, int priority, Instant from, Instant to) {
        Map<UUID, Integer> priorityByBand = memberRepository
                .findByUserIdAndStatus(userId, MembershipStatus.ACTIVE).stream()
                .collect(Collectors.toMap(BandMember::getBandId, BandMember::getPriority, (a, b) -> a));
        return rehearsalResponses.findActiveForUserBetween(userId, RehearsalStatus.CANCELLED, from, to).stream()
                .filter(response -> response.getStatus() != ParticipantResponse.DECLINED)
                .filter(response -> {
                    UUID otherBand = response.getRehearsal().getBandId();
                    return (bandId != null && otherBand.equals(bandId)) || priorityByBand.getOrDefault(otherBand, 2) <= priority;
                })
                .map(response -> new Span(
                        response.getRehearsal().getStartsAt(),
                        response.getRehearsal().getEndsAt()))
                .toList();
    }

    /** Resta los intervalos ocupados de las franjas libres. */
    static List<Span> subtract(List<Span> spans, List<Span> busy) {
        List<Span> ordered = busy.stream().sorted(Comparator.comparing(Span::start)).toList();
        List<Span> result = new ArrayList<>();
        for (Span span : spans) {
            Instant cursor = span.start();
            for (Span taken : ordered) {
                if (!taken.end().isAfter(cursor) || !taken.start().isBefore(span.end())) {
                    continue;
                }
                if (taken.start().isAfter(cursor)) {
                    result.add(new Span(cursor, taken.start()));
                }
                if (taken.end().isAfter(cursor)) {
                    cursor = taken.end();
                }
                if (!cursor.isBefore(span.end())) {
                    break;
                }
            }
            if (cursor.isBefore(span.end())) {
                result.add(new Span(cursor, span.end()));
            }
        }
        return result;
    }

    /** Estado de cada día para la propia persona: declarado menos lo ya agendado en cualquiera de sus grupos. */
    @Transactional(readOnly = true)
    public List<PersonalDayDto> personalDays(UUID userId, LocalDate from, LocalDate to) {
        if (to.isBefore(from) || Duration.between(from.atStartOfDay(), to.atStartOfDay()).toDays() >= MAX_RANGE_DAYS) {
            throw new ApiProblemException(HttpStatus.BAD_REQUEST, "invalid-range", "Invalid date range",
                    "INVALID_RANGE", "The range must be ordered and at most 90 days long.");
        }
        UserProfileResponse profile = userService.getProfiles(List.of(userId)).get(userId);
        ZoneId zone = profile == null ? ZoneId.of("UTC") : ZoneId.of(profile.timezone());
        String name = profile == null ? "Usuario" : profile.displayName();

        LocalDate windowFrom = from.minusDays(1);
        LocalDate windowTo = to.plusDays(1);
        Map<Integer, AvailabilityRule> userRules = ruleRepository.findByUserIdIn(List.of(userId)).stream()
                .collect(Collectors.toMap(AvailabilityRule::getDayOfWeek, Function.identity()));
        Map<LocalDate, AvailabilityOverride> userOverrides = overrideRepository
                .findByUserIdInAndDateBetween(List.of(userId), windowFrom, windowTo).stream()
                .collect(Collectors.toMap(AvailabilityOverride::getDate, Function.identity()));
        Instant busyFrom = windowFrom.atStartOfDay(zone).toInstant();
        Instant busyTo = windowTo.plusDays(1).atStartOfDay(zone).toInstant();
        // Calendario propio: cualquier ensayo ocupa, sea cual sea la prioridad de su grupo.
        List<Span> busy = busySpans(userId, null, Integer.MAX_VALUE, busyFrom, busyTo);

        List<PersonalDayDto> days = new ArrayList<>();
        for (LocalDate day = from; !day.isAfter(to); day = day.plusDays(1)) {
            MemberAvailability raw = availabilityOf(userId, name, zone, day, day, userRules, userOverrides);
            List<Span> free = subtract(raw.spans(), busy);
            String state;
            if (!raw.declared()) {
                state = "UNDECLARED";
            } else if (free.isEmpty()) {
                state = "BUSY";
            } else if (totalMinutes(free) < totalMinutes(raw.spans())) {
                state = "PARTIAL";
            } else {
                state = "FREE";
            }
            List<SpanDto> spans = free.stream().map(span -> new SpanDto(span.start(), span.end())).toList();
            days.add(new PersonalDayDto(day, state, spans));
        }
        return days;
    }

    private static long totalMinutes(List<Span> spans) {
        return spans.stream().mapToLong(span -> Duration.between(span.start(), span.end()).toMinutes()).sum();
    }

    /** Ensayos de otros grupos menos prioritarios que el agendado: se ceden y se muestran como aviso. */
    private List<YieldedBusy> yieldedBusy(UUID userId, String displayName, UUID bandId, int priority,
            Instant from, Instant to) {
        Map<UUID, Integer> priorityByBand = memberRepository
                .findByUserIdAndStatus(userId, MembershipStatus.ACTIVE).stream()
                .collect(Collectors.toMap(BandMember::getBandId, BandMember::getPriority, (a, b) -> a));
        return rehearsalResponses.findActiveForUserBetween(userId, RehearsalStatus.CANCELLED, from, to).stream()
                .filter(response -> response.getStatus() != ParticipantResponse.DECLINED)
                .filter(response -> {
                    UUID otherBand = response.getRehearsal().getBandId();
                    return !otherBand.equals(bandId) && priorityByBand.getOrDefault(otherBand, 2) > priority;
                })
                .map(response -> new YieldedBusy(userId, displayName,
                        response.getRehearsal().getBandId(),
                        new Span(response.getRehearsal().getStartsAt(), response.getRehearsal().getEndsAt())))
                .toList();
    }

    private record YieldedBusy(UUID userId, String displayName, UUID bandId, Span span) {
    }

    private record MemberAvailability(UUID userId, String displayName, boolean declared, List<Span> spans) {
    }
}
