package com.rehearsals.rehearsals.api;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class RehearsalDtos {

    private RehearsalDtos() {
    }

    public record CreateRehearsalRequest(
            @NotNull Instant startsAt,
            @NotNull Instant endsAt,
            @Size(max = 120) String location,
            @Size(max = 2000) String description) {
    }

    public record RespondRequest(@NotNull String status) {
    }

    /** Campos opcionales: solo se aplican los que lleguen informados. */
    public record UpdateRehearsalRequest(
            Instant startsAt,
            Instant endsAt,
            @Size(max = 120) String location,
            @Size(max = 2000) String description) {
    }

    public record ParticipantDto(
            UUID userId, String displayName, String response, boolean removed, Instant avatarUpdatedAt) {
    }

    public record WarningDto(String code, String message) {
    }

    public record RehearsalDetail(
            UUID id,
            String status,
            long version,
            Instant startsAt,
            Instant endsAt,
            String location,
            String description,
            boolean expired,
            List<ParticipantDto> participants,
            List<WarningDto> warnings,
            boolean canModify) {
    }

    public record RehearsalSummary(
            UUID id,
            String status,
            Instant startsAt,
            Instant endsAt,
            String location,
            boolean expired,
            String myResponse) {
    }

    /** Ensayo de cualquiera de mis grupos, para el calendario personal. */
    public record MyRehearsalSummary(
            UUID id,
            UUID bandId,
            String bandName,
            String status,
            Instant startsAt,
            Instant endsAt,
            String location,
            boolean expired,
            String myResponse) {
    }
}
