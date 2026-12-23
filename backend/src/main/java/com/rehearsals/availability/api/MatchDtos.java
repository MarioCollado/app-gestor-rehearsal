package com.rehearsals.availability.api;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class MatchDtos {

    private MatchDtos() {
    }

    public record MatchDayResponse(
            LocalDate date,
            DeclarationDto declaration,
            List<SpanDto> declaredOverlap,
            FullGroupMatchDto fullGroupMatch,
            List<ConflictDto> conflicts) {
    }

    /** Ensayo de otro grupo menos prioritario que la persona cede al agendar este grupo. */
    public record ConflictDto(UUID userId, String displayName, String bandName, Instant start, Instant end) {
    }

    public record DeclarationDto(boolean complete, List<MissingMemberDto> missing) {
    }

    public record MissingMemberDto(UUID userId, String displayName) {
    }

    public record SpanDto(Instant start, Instant end) {
    }

    public record FullGroupMatchDto(boolean available, List<SpanDto> spans) {
    }

    /** Estado propio de un día: UNDECLARED (sin declarar), BUSY (sin hueco libre), PARTIAL (hueco parcial) o FREE. */
    public record PersonalDayDto(LocalDate date, String state, List<SpanDto> spans) {
    }
}
