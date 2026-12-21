package com.rehearsals.friends.api;

import com.rehearsals.instruments.domain.Instrument;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record FriendResponse(
        UUID userId,
        String displayName,
        Instant avatarUpdatedAt,
        List<Instrument> instruments) {
}
