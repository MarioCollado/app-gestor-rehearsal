package com.rehearsals.bands.api;

import com.rehearsals.bands.domain.Band;
import com.rehearsals.bands.domain.BandRole;
import java.util.UUID;

public record BandResponse(
        UUID id,
        String name,
        String timezone,
        int minRehearsalMinutes,
        BandRole role) {

    public static BandResponse of(Band band, BandRole role) {
        return new BandResponse(
                band.getId(),
                band.getName(),
                band.getTimezone(),
                band.getMinRehearsalMinutes(),
                role);
    }
}
