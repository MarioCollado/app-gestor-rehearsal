package com.rehearsals.bands.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

/**
 * Alta de grupo. {@code friendIds} opcional: amigos aceptados que se añaden como miembros.
 */
public record CreateBandRequest(
        @NotBlank @Size(max = 80) String name,
        @NotBlank @Size(max = 64) String timezone,
        Integer minRehearsalMinutes,
        @Size(max = 50) List<UUID> friendIds,
        @Pattern(regexp = "LILA|AZUL|ROSA|NARANJA|TURQUESA") String colorKey) {

    public CreateBandRequest(String name, String timezone, Integer minRehearsalMinutes) {
        this(name, timezone, minRehearsalMinutes, List.of(), null);
    }

    public CreateBandRequest(String name, String timezone, Integer minRehearsalMinutes, List<UUID> friendIds) {
        this(name, timezone, minRehearsalMinutes, friendIds, null);
    }
}
