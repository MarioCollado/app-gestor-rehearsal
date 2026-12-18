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
            FullGroupMatchDto fullGroupMatch) {
    }

    public record DeclarationDto(boolean complete, List<MissingMemberDto> missing) {
    }

    public record MissingMemberDto(UUID userId, String displayName) {
    }

    public record SpanDto(Instant start, Instant end) {
    }

    public record FullGroupMatchDto(boolean available, List<SpanDto> spans) {
    }
}
