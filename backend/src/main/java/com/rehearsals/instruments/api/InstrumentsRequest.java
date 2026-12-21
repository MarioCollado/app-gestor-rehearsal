package com.rehearsals.instruments.api;

import com.rehearsals.instruments.domain.Instrument;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/** Lista vacía = quitar todos. Sin repetidos: el servicio los descarta. */
public record InstrumentsRequest(@NotNull @Size(max = 15) List<@NotNull Instrument> instruments) {
}
