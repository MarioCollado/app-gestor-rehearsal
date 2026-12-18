package com.rehearsals.availability.api;

import com.rehearsals.availability.domain.AvailabilityMode;
import java.time.LocalDate;
import java.util.List;

/** Respuesta común para reglas semanales (dayOfWeek) y excepciones (date). */
public record DayAvailabilityResponse(
        Integer dayOfWeek,
        LocalDate date,
        AvailabilityMode mode,
        List<IntervalDto> intervals) {
}
