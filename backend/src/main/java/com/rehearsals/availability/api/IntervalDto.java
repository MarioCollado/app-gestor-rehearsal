package com.rehearsals.availability.api;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public record IntervalDto(
        @Min(0) @Max(1440) int startMinute,
        @Min(0) @Max(1440) int endMinute) {
}
