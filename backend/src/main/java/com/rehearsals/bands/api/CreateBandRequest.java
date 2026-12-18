package com.rehearsals.bands.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateBandRequest(
        @NotBlank @Size(max = 80) String name,
        @NotBlank @Size(max = 64) String timezone,
        Integer minRehearsalMinutes) {
}
