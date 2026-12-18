package com.rehearsals.bands.api;

import jakarta.validation.constraints.Size;

/** Todos los campos son opcionales; solo se aplican los que lleguen informados. */
public record UpdateBandRequest(
        @Size(max = 80) String name,
        @Size(max = 64) String timezone,
        Integer minRehearsalMinutes) {
}
