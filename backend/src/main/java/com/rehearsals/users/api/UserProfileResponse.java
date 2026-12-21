package com.rehearsals.users.api;

import java.time.Instant;
import java.time.LocalDate;
import com.rehearsals.instruments.domain.Instrument;
import java.util.List;
import java.util.UUID;

/** avatarUpdatedAt es null si no hay foto; el móvil lo usa también para evitar caché obsoleta. */
public record UserProfileResponse(
        UUID id,
        String email,
        String displayName,
        String timezone,
        LocalDate birthDate,
        Integer age,
        String gender,
        Instant avatarUpdatedAt,
        List<Instrument> instruments) {
}
