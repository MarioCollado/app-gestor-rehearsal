package com.rehearsals.bands.api;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

/** Prioridad del músico en un grupo: 1 alta, 2 media, 3 baja. */
public record PriorityRequest(@Min(1) @Max(3) int priority) {
}
