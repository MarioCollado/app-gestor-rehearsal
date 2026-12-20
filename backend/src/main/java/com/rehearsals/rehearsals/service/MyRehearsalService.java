package com.rehearsals.rehearsals.service;

import com.rehearsals.bands.domain.Band;
import com.rehearsals.common.error.ApiProblemException;
import com.rehearsals.bands.repository.BandRepository;
import com.rehearsals.rehearsals.api.RehearsalDtos.MyRehearsalSummary;
import com.rehearsals.rehearsals.domain.Rehearsal;
import com.rehearsals.rehearsals.domain.RehearsalResponse;
import com.rehearsals.rehearsals.domain.RehearsalStatus;
import com.rehearsals.rehearsals.repository.RehearsalResponseRepository;
import com.rehearsals.users.service.UserService;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Calendario personal: ensayos de todos los grupos del usuario. */
@Service
public class MyRehearsalService {

    private static final int MAX_RANGE_DAYS = 90;

    private final RehearsalResponseRepository responseRepository;
    private final BandRepository bandRepository;

    public MyRehearsalService(RehearsalResponseRepository responseRepository, BandRepository bandRepository) {
        this.responseRepository = responseRepository;
        this.bandRepository = bandRepository;
    }

    @Transactional(readOnly = true)
    public List<MyRehearsalSummary> list(UUID userId, LocalDate from, LocalDate to, String zoneId) {
        UserService.validateTimezone(zoneId);
        ZoneId zone = ZoneId.of(zoneId);
        if (to.isBefore(from) || Duration.between(from.atStartOfDay(), to.atStartOfDay()).toDays() >= MAX_RANGE_DAYS) {
            throw new ApiProblemException(HttpStatus.BAD_REQUEST, "invalid-range", "Invalid date range", "INVALID_RANGE",
                    "El rango debe estar ordenado y tener como máximo 90 días.");
        }
        List<RehearsalResponse> responses = responseRepository.findActiveForUserBetween(
                userId,
                RehearsalStatus.CANCELLED,
                from.atStartOfDay(zone).toInstant(),
                to.plusDays(1).atStartOfDay(zone).toInstant());
        if (responses.isEmpty()) {
            return List.of();
        }

        Set<UUID> bandIds = responses.stream().map(r -> r.getRehearsal().getBandId()).collect(Collectors.toSet());
        Map<UUID, String> bandNames = bandRepository.findAllByIdInAndDeletedAtIsNull(bandIds).stream()
                .collect(Collectors.toMap(Band::getId, Band::getName));
        Instant now = Instant.now();

        return responses.stream().map(response -> {
            Rehearsal rehearsal = response.getRehearsal();
            return new MyRehearsalSummary(
                    rehearsal.getId(),
                    rehearsal.getBandId(),
                    bandNames.getOrDefault(rehearsal.getBandId(), "Grupo"),
                    rehearsal.getStatus().name(),
                    rehearsal.getStartsAt(),
                    rehearsal.getEndsAt(),
                    rehearsal.getLocation(),
                    RehearsalService.isExpired(rehearsal, now),
                    response.getStatus().name());
        }).toList();
    }
}
