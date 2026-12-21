package com.rehearsals.bands.api;

import com.rehearsals.bands.domain.BandRole;
import java.time.Instant;
import com.rehearsals.instruments.domain.Instrument;
import java.util.List;
import java.util.UUID;

public record MemberResponse(
        UUID userId,
        String displayName,
        BandRole role,
        Instant joinedAt,
        Instant avatarUpdatedAt,
        List<Instrument> instruments) {
}
