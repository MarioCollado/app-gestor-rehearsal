package com.rehearsals.availability.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.rehearsals.availability.domain.AvailabilityCore.Span;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class MatchServiceSubtractTest {

    private static final Instant T0 = Instant.parse("2026-12-26T10:00:00Z");

    private static Instant h(int hours) {
        return T0.plusSeconds(hours * 3600L);
    }

    private static Span span(int fromHour, int toHour) {
        return new Span(h(fromHour), h(toHour));
    }

    @Test
    @DisplayName("normal: sin ocupaciones, la franja queda intacta")
    void noBusyKeepsSpan() {
        List<Span> result = MatchService.subtract(List.of(span(10, 14)), List.of());
        assertEquals(List.of(span(10, 14)), result);
    }

    @Test
    @DisplayName("normal: un ensayo en medio parte la franja en dos")
    void busyInMiddleSplits() {
        List<Span> result = MatchService.subtract(List.of(span(10, 18)), List.of(span(12, 14)));
        assertEquals(List.of(span(10, 12), span(14, 18)), result);
    }

    @Test
    @DisplayName("normal: un ensayo al principio recorta el inicio")
    void busyAtStartTrimsStart() {
        List<Span> result = MatchService.subtract(List.of(span(10, 14)), List.of(span(9, 11)));
        assertEquals(List.of(span(11, 14)), result);
    }

    @Test
    @DisplayName("normal: un ensayo al final recorta el fin")
    void busyAtEndTrimsEnd() {
        List<Span> result = MatchService.subtract(List.of(span(10, 14)), List.of(span(13, 16)));
        assertEquals(List.of(span(10, 13)), result);
    }

    @Test
    @DisplayName("límite: ocupación que cubre toda la franja no deja nada")
    void busyCoversWholeSpan() {
        List<Span> result = MatchService.subtract(List.of(span(10, 14)), List.of(span(9, 15)));
        assertEquals(List.of(), result);
    }

    @Test
    @DisplayName("límite: ocupación fuera de la franja no cambia nada")
    void busyOutsideIsIgnored() {
        List<Span> result = MatchService.subtract(List.of(span(10, 14)), List.of(span(15, 18)));
        assertEquals(List.of(span(10, 14)), result);
    }

    @Test
    @DisplayName("límite: ocupación que solo toca un extremo no recorta")
    void touchingEdgeIsIgnored() {
        assertEquals(List.of(span(10, 14)),
                MatchService.subtract(List.of(span(10, 14)), List.of(span(14, 16))));
        assertEquals(List.of(span(10, 14)),
                MatchService.subtract(List.of(span(10, 14)), List.of(span(8, 10))));
    }

    @Test
    @DisplayName("límite: ocupaciones desordenadas y solapadas se tratan como una sola")
    void overlappingUnorderedBusyAreMerged() {
        List<Span> result = MatchService.subtract(
                List.of(span(9, 20)),
                List.of(span(15, 17), span(11, 13), span(12, 16)));
        assertEquals(List.of(span(9, 11), span(17, 20)), result);
    }

    @Test
    @DisplayName("límite: sin franjas no hay resultado")
    void noSpansNoResult() {
        assertEquals(List.of(), MatchService.subtract(List.of(), List.of(span(10, 12))));
    }

    @Test
    @DisplayName("límite: varias franjas se restan cada una por separado")
    void multipleSpansAreIndependent() {
        List<Span> result = MatchService.subtract(
                List.of(span(9, 11), span(13, 15)),
                List.of(span(10, 14)));
        assertEquals(List.of(span(9, 10), span(14, 15)), result);
    }
}
