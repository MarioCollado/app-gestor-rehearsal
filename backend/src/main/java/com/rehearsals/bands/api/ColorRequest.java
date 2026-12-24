package com.rehearsals.bands.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/** Color compartido del grupo. */
public record ColorRequest(
        @NotBlank @Pattern(regexp = "LILA|AZUL|ROSA|NARANJA|TURQUESA") String colorKey) {
}
