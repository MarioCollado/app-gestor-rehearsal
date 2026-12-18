package com.rehearsals.availability.api;

import com.rehearsals.availability.domain.AvailabilityMode;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;

public record AvailabilityRequest(
        @NotNull AvailabilityMode mode,
        @Valid List<IntervalDto> intervals) {
}
