package com.rehearsals.rehearsals.service;

import com.rehearsals.availability.api.MatchDtos.FullGroupMatchDto;
import com.rehearsals.availability.api.MatchDtos.MatchDayResponse;
import com.rehearsals.availability.api.MatchDtos.SpanDto;
import com.rehearsals.availability.service.MatchService;
import com.rehearsals.auth.security.AuthenticatedUser;
import com.rehearsals.bands.api.BandResponse;
import com.rehearsals.bands.domain.BandMember;
import com.rehearsals.bands.domain.BandRole;
import com.rehearsals.bands.domain.MembershipStatus;
import com.rehearsals.bands.event.MemberLeftBand;
import com.rehearsals.bands.repository.BandMemberRepository;
import com.rehearsals.bands.service.BandAccess;
import com.rehearsals.bands.service.BandService;
import com.rehearsals.common.error.ApiProblemException;
import com.rehearsals.rehearsals.api.RehearsalDtos.CreateRehearsalRequest;
import com.rehearsals.rehearsals.api.RehearsalDtos.ParticipantDto;
import com.rehearsals.rehearsals.api.RehearsalDtos.UpdateRehearsalRequest;
import com.rehearsals.rehearsals.api.RehearsalDtos.RehearsalDetail;
import com.rehearsals.rehearsals.api.RehearsalDtos.RehearsalSummary;
import com.rehearsals.rehearsals.api.RehearsalDtos.WarningDto;
import com.rehearsals.rehearsals.domain.ParticipantResponse;
import com.rehearsals.rehearsals.domain.Rehearsal;
import com.rehearsals.rehearsals.domain.RehearsalResponse;
import com.rehearsals.rehearsals.domain.RehearsalStatus;
import com.rehearsals.rehearsals.repository.RehearsalRepository;
import com.rehearsals.notifications.domain.NotificationType;
import com.rehearsals.notifications.service.NotificationService;
import com.rehearsals.rehearsals.repository.RehearsalResponseRepository;
import com.rehearsals.users.api.UserProfileResponse;
import com.rehearsals.users.service.UserService;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.context.event.EventListener;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RehearsalService {

    private static final int MAX_RANGE_DAYS = 90;

    private final RehearsalRepository rehearsalRepository;
    private final RehearsalResponseRepository responseRepository;
    private final BandMemberRepository memberRepository;
    private final BandAccess bandAccess;
    private final BandService bandService;
    private final MatchService matchService;
    private final UserService userService;
    private final NotificationService notificationService;

    public RehearsalService(
            RehearsalRepository rehearsalRepository,
            RehearsalResponseRepository responseRepository,
            BandMemberRepository memberRepository,
            BandAccess bandAccess,
            BandService bandService,
            MatchService matchService,
            UserService userService,
            NotificationService notificationService) {
        this.notificationService = notificationService;
        this.rehearsalRepository = rehearsalRepository;
        this.responseRepository = responseRepository;
        this.memberRepository = memberRepository;
        this.bandAccess = bandAccess;
        this.bandService = bandService;
        this.matchService = matchService;
        this.userService = userService;
    }

    @Transactional
    public RehearsalDetail propose(UUID bandId, UUID userId, CreateRehearsalRequest request) {
        BandResponse band = bandService.get(bandId, userId);
        ZoneId zone = ZoneId.of(band.timezone());
        Instant now = Instant.now();

        if (!request.startsAt().isAfter(now)) {
            throw problem(HttpStatus.BAD_REQUEST, "rehearsal-in-past", "Rehearsal in the past",
                    "REHEARSAL_IN_PAST", "El ensayo debe empezar en el futuro.");
        }
        if (!request.endsAt().isAfter(request.startsAt())) {
            throw problem(HttpStatus.BAD_REQUEST, "invalid-time-range", "Invalid time range",
                    "INVALID_TIME_RANGE", "La hora de fin debe ser posterior a la de inicio.");
        }
        requireQuarterHour(request.startsAt(), zone);
        requireQuarterHour(request.endsAt(), zone);

        Rehearsal rehearsal = new Rehearsal(UUID.randomUUID(), bandId, userId, request.startsAt(), request.endsAt(),
                blankToNull(request.location()), blankToNull(request.description()), now);
        List<BandMember> members = memberRepository.findByBandIdAndStatusOrderByJoinedAtAsc(
                bandId, MembershipStatus.ACTIVE);
        members.forEach(member -> rehearsal.addParticipant(member.getUserId()));
        rehearsalRepository.save(rehearsal);

        List<WarningDto> warnings = warningsFor(bandId, userId, rehearsal, zone, members.stream()
                .map(BandMember::getUserId).toList());
        return detail(rehearsal, userId, warnings, now);
    }

    @Transactional(readOnly = true)
    public List<RehearsalSummary> list(UUID bandId, UUID userId, LocalDate from, LocalDate to) {
        BandResponse band = bandService.get(bandId, userId);
        ZoneId zone = ZoneId.of(band.timezone());
        if (to.isBefore(from) || Duration.between(from.atStartOfDay(), to.atStartOfDay()).toDays() >= MAX_RANGE_DAYS) {
            throw problem(HttpStatus.BAD_REQUEST, "invalid-range", "Invalid date range", "INVALID_RANGE",
                    "El rango debe estar ordenado y tener como máximo 90 días.");
        }
        Instant now = Instant.now();
        return rehearsalRepository.findByBandIdAndStartsAtBetweenOrderByStartsAtAsc(
                        bandId, from.atStartOfDay(zone).toInstant(), to.plusDays(1).atStartOfDay(zone).toInstant())
                .stream()
                .map(rehearsal -> new RehearsalSummary(
                        rehearsal.getId(),
                        rehearsal.getStatus().name(),
                        rehearsal.getStartsAt(),
                        rehearsal.getEndsAt(),
                        rehearsal.getLocation(),
                        isExpired(rehearsal, now),
                        rehearsal.responseOf(userId)
                                .filter(RehearsalResponse::isActive)
                                .map(r -> r.getStatus().name())
                                .orElse(null)))
                .toList();
    }

    @Transactional(readOnly = true)
    public RehearsalDetail get(UUID rehearsalId, UUID userId) {
        Rehearsal rehearsal = rehearsalRepository.findById(rehearsalId).orElseThrow(this::notFound);
        bandAccess.requireActiveMember(rehearsal.getBandId(), userId);
        return detail(rehearsal, userId, List.of(), Instant.now());
    }

    /** Responder: bloqueo de fila; solo participantes activos, solo en PROPOSED y antes del inicio. */
    @Transactional
    public RehearsalDetail respond(UUID rehearsalId, UUID userId, String rawStatus) {
        ParticipantResponse status = parseResponse(rawStatus);
        Rehearsal rehearsal = rehearsalRepository.findByIdForUpdate(rehearsalId).orElseThrow(this::notFound);
        bandAccess.requireActiveMember(rehearsal.getBandId(), userId);
        Instant now = Instant.now();

        RehearsalResponse response = rehearsal.responseOf(userId)
                .filter(RehearsalResponse::isActive)
                .orElseThrow(() -> problem(HttpStatus.FORBIDDEN, "not-a-participant", "Not a participant",
                        "NOT_A_PARTICIPANT", "No participas en este ensayo."));
        if (rehearsal.getStatus() != RehearsalStatus.PROPOSED) {
            throw problem(HttpStatus.CONFLICT, "rehearsal-not-proposed", "Rehearsal not proposed",
                    "REHEARSAL_NOT_PROPOSED", "El ensayo ya no admite respuestas.");
        }
        if (isExpired(rehearsal, now)) {
            throw problem(HttpStatus.CONFLICT, "rehearsal-started", "Rehearsal started",
                    "REHEARSAL_STARTED", "El ensayo ya ha empezado.");
        }

        response.respond(status, now);
        recalculate(rehearsal, now);
        return detail(rehearsal, userId, List.of(), now);
    }

    /**
     * Modificar ensayo. Requiere la versión esperada (If-Match): si no coincide, 412.
     * Cambiar fecha u hora reinicia respuestas; cambiar lugar o descripción no.
     */
    @Transactional
    public RehearsalDetail modify(UUID rehearsalId, UUID userId, long expectedVersion, UpdateRehearsalRequest request) {
        Rehearsal rehearsal = rehearsalRepository.findByIdForUpdate(rehearsalId).orElseThrow(this::notFound);
        BandMember membership = bandAccess.requireActiveMember(rehearsal.getBandId(), userId);
        boolean isCreator = rehearsal.getCreatedBy().equals(userId);
        if (!isCreator && membership.getRole() == BandRole.MEMBER) {
            throw problem(HttpStatus.FORBIDDEN, "forbidden-role", "Forbidden", "FORBIDDEN_ROLE",
                    "Solo el creador, un ADMIN o el OWNER pueden modificar el ensayo.");
        }
        if (rehearsal.getVersion() != expectedVersion) {
            throw problem(HttpStatus.PRECONDITION_FAILED, "version-mismatch", "Version mismatch",
                    "VERSION_MISMATCH", "El ensayo ha cambiado. Recarga antes de modificarlo.");
        }
        if (rehearsal.getStatus() == RehearsalStatus.CANCELLED) {
            throw problem(HttpStatus.CONFLICT, "rehearsal-not-modifiable", "Rehearsal not modifiable",
                    "REHEARSAL_NOT_MODIFIABLE", "Un ensayo cancelado no se puede modificar.");
        }
        Instant now = Instant.now();
        if (!rehearsal.getStartsAt().isAfter(now)) {
            throw problem(HttpStatus.CONFLICT, "rehearsal-started", "Rehearsal started",
                    "REHEARSAL_STARTED", "El ensayo ya ha empezado.");
        }

        ZoneId zone = ZoneId.of(bandService.get(rehearsal.getBandId(), userId).timezone());
        Instant newStart = request.startsAt() != null ? request.startsAt() : rehearsal.getStartsAt();
        Instant newEnd = request.endsAt() != null ? request.endsAt() : rehearsal.getEndsAt();
        boolean timeChanged = !newStart.equals(rehearsal.getStartsAt()) || !newEnd.equals(rehearsal.getEndsAt());

        if (timeChanged) {
            if (!newStart.isAfter(now)) {
                throw problem(HttpStatus.BAD_REQUEST, "rehearsal-in-past", "Rehearsal in the past",
                        "REHEARSAL_IN_PAST", "El ensayo debe empezar en el futuro.");
            }
            if (!newEnd.isAfter(newStart)) {
                throw problem(HttpStatus.BAD_REQUEST, "invalid-time-range", "Invalid time range",
                        "INVALID_TIME_RANGE", "La hora de fin debe ser posterior a la de inicio.");
            }
            requireQuarterHour(newStart, zone);
            requireQuarterHour(newEnd, zone);
            rehearsal.reschedule(newStart, newEnd, now);
        }

        if (request.location() != null || request.description() != null) {
            String location = request.location() != null ? blankToNull(request.location()) : rehearsal.getLocation();
            String description = request.description() != null
                    ? blankToNull(request.description())
                    : rehearsal.getDescription();
            rehearsal.updateDetails(location, description, now);
        }
        if (timeChanged || request.location() != null || request.description() != null) {
            notifyActive(rehearsal, userId, NotificationType.REHEARSAL_MODIFIED);
        }
        return detail(rehearsal, userId, List.of(), now);
    }

    @Transactional
    public void cancel(UUID rehearsalId, UUID userId) {
        Rehearsal rehearsal = rehearsalRepository.findByIdForUpdate(rehearsalId).orElseThrow(this::notFound);
        BandMember membership = bandAccess.requireActiveMember(rehearsal.getBandId(), userId);
        boolean isCreator = rehearsal.getCreatedBy().equals(userId);
        if (!isCreator && membership.getRole() == BandRole.MEMBER) {
            throw problem(HttpStatus.FORBIDDEN, "forbidden-role", "Forbidden", "FORBIDDEN_ROLE",
                    "Solo el creador, un ADMIN o el OWNER pueden cancelar el ensayo.");
        }
        if (rehearsal.getStatus() == RehearsalStatus.CANCELLED) {
            throw problem(HttpStatus.CONFLICT, "rehearsal-not-cancellable", "Rehearsal not cancellable",
                    "REHEARSAL_NOT_CANCELLABLE", "El ensayo ya está cancelado.");
        }
        rehearsal.cancel(userId, Instant.now());
        notifyActive(rehearsal, userId, NotificationType.REHEARSAL_CANCELLED);
    }

    /** Al salir o ser expulsado, sus respuestas en propuestas abiertas se retiran y se recalcula. */
    @EventListener
    @Transactional
    public void onMemberLeft(MemberLeftBand event) {
        Instant now = Instant.now();
        for (Rehearsal rehearsal : rehearsalRepository.findByBandIdAndStatus(event.bandId(), RehearsalStatus.PROPOSED)) {
            rehearsal.responseOf(event.userId()).ifPresent(response -> response.markRemoved(now));
            notifyActive(rehearsal, event.userId(), NotificationType.PARTICIPANT_LEFT);
            recalculate(rehearsal, now);
        }
    }

    private void notifyActive(Rehearsal rehearsal, UUID exceptUserId, NotificationType type) {
        List<UUID> recipients = rehearsal.activeResponses().stream()
                .map(RehearsalResponse::getUserId)
                .filter(id -> !id.equals(exceptUserId))
                .toList();
        notificationService.notify(recipients, type, Map.of(
                "bandId", rehearsal.getBandId().toString(),
                "rehearsalId", rehearsal.getId().toString(),
                "startsAt", rehearsal.getStartsAt().toString()));
    }

    /**
     * Regla de confirmación: cualquier DECLINED mantiene PROPOSED; todas ACCEPTED confirman;
     * sin participantes activos se cancela. Los ensayos ya empezados no cambian.
     */
    private void recalculate(Rehearsal rehearsal, Instant now) {
        if (rehearsal.getStatus() != RehearsalStatus.PROPOSED || isExpired(rehearsal, now)) {
            return;
        }
        List<RehearsalResponse> active = rehearsal.activeResponses();
        if (active.isEmpty()) {
            rehearsal.cancel(null, now);
            notifyActive(rehearsal, null, NotificationType.REHEARSAL_CANCELLED);
            return;
        }
        if (active.stream().anyMatch(r -> r.getStatus() == ParticipantResponse.DECLINED)) {
            return;
        }
        if (active.stream().allMatch(r -> r.getStatus() == ParticipantResponse.ACCEPTED)) {
            rehearsal.confirm(now);
            notifyActive(rehearsal, null, NotificationType.REHEARSAL_CONFIRMED);
        }
    }

    private List<WarningDto> warningsFor(UUID bandId, UUID userId, Rehearsal rehearsal, ZoneId zone,
            List<UUID> participantIds) {
        List<WarningDto> warnings = new ArrayList<>();
        LocalDate day = rehearsal.getStartsAt().atZone(zone).toLocalDate();
        MatchDayResponse matchDay = matchService.matches(bandId, userId, day, day).get(0);

        if (!matchDay.declaration().complete()) {
            warnings.add(new WarningDto("MISSING_DECLARATIONS",
                    "Faltan miembros por declarar su disponibilidad."));
        }
        FullGroupMatchDto full = matchDay.fullGroupMatch();
        boolean contained = full.available() && full.spans().stream().anyMatch(span ->
                !span.start().isAfter(rehearsal.getStartsAt()) && !span.end().isBefore(rehearsal.getEndsAt()));
        if (!contained) {
            warnings.add(new WarningDto("NO_FULL_MATCH",
                    "La franja no está incluida en la disponibilidad común completa del grupo."));
        }
        if (!responseRepository.findConflictingUserIds(participantIds, RehearsalStatus.CONFIRMED,
                rehearsal.getStartsAt(), rehearsal.getEndsAt()).isEmpty()) {
            warnings.add(new WarningDto("PARTICIPANT_CONFLICT",
                    "Algún participante tiene otro ensayo confirmado que se solapa."));
        }
        return warnings;
    }

    private RehearsalDetail detail(Rehearsal rehearsal, UUID viewerId, List<WarningDto> warnings, Instant now) {
        BandMember viewer = bandAccess.requireActiveMember(rehearsal.getBandId(), viewerId);
        boolean canModify = rehearsal.getStatus() != RehearsalStatus.CANCELLED
                && rehearsal.getStartsAt().isAfter(now)
                && (rehearsal.getCreatedBy().equals(viewerId) || viewer.getRole() != BandRole.MEMBER);
        Map<UUID, UserProfileResponse> profiles = userService.getProfiles(
                rehearsal.getResponses().stream().map(RehearsalResponse::getUserId).toList());
        List<ParticipantDto> participants = rehearsal.getResponses().stream()
                .map(response -> new ParticipantDto(
                        response.getUserId(),
                        profiles.containsKey(response.getUserId())
                                ? profiles.get(response.getUserId()).displayName()
                                : "Usuario",
                        response.getStatus().name(),
                        !response.isActive(),
                        profiles.containsKey(response.getUserId())
                                ? profiles.get(response.getUserId()).avatarUpdatedAt()
                                : null))
                .toList();
        return new RehearsalDetail(
                rehearsal.getId(),
                rehearsal.getStatus().name(),
                rehearsal.getVersion(),
                rehearsal.getStartsAt(),
                rehearsal.getEndsAt(),
                rehearsal.getLocation(),
                rehearsal.getDescription(),
                isExpired(rehearsal, now),
                participants,
                warnings,
                canModify);
    }

    static boolean isExpired(Rehearsal rehearsal, Instant now) {
        return rehearsal.getStatus() == RehearsalStatus.PROPOSED && !rehearsal.getStartsAt().isAfter(now);
    }

    private static void requireQuarterHour(Instant instant, ZoneId zone) {
        ZonedDateTime local = instant.atZone(zone);
        if (local.getMinute() % 15 != 0 || local.getSecond() != 0 || local.getNano() != 0) {
            throw problem(HttpStatus.BAD_REQUEST, "invalid-quarter-hour", "Invalid time",
                    "INVALID_QUARTER_HOUR", "Las horas deben ser múltiplos de 15 minutos.");
        }
    }

    private static ParticipantResponse parseResponse(String raw) {
        try {
            ParticipantResponse parsed = ParticipantResponse.valueOf(raw);
            if (parsed == ParticipantResponse.PENDING) {
                throw new IllegalArgumentException();
            }
            return parsed;
        } catch (IllegalArgumentException ex) {
            throw problem(HttpStatus.BAD_REQUEST, "invalid-response", "Invalid response", "INVALID_RESPONSE",
                    "El estado debe ser ACCEPTED o DECLINED.");
        }
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private ApiProblemException notFound() {
        return problem(HttpStatus.NOT_FOUND, "rehearsal-not-found", "Rehearsal not found",
                "REHEARSAL_NOT_FOUND", "Ensayo no encontrado.");
    }

    private static ApiProblemException problem(HttpStatus status, String slug, String title, String code, String detail) {
        return new ApiProblemException(status, slug, title, code, detail);
    }
}
