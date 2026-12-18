package com.rehearsals.bands.api;

import com.rehearsals.bands.domain.BandRole;
import jakarta.validation.constraints.NotNull;

public record ChangeRoleRequest(@NotNull BandRole role) {
}
