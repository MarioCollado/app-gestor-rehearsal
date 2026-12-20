package com.rehearsals.availability.domain;

import static org.assertj.core.api.Assertions.assertThat;

import com.rehearsals.availability.domain.AvailabilityCore.MinuteInterval;
import com.rehearsals.availability.domain.AvailabilityCore.Span;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import org.junit.jupiter.api.Test;

/** Cambio de hora en Europe/Madrid: 28/03/2027 salta de 02:00 a 03:00; 31/10/2027 repite de 03:00 a 02:00. */
class AvailabilityCoreTest {

    private static final ZoneId MADRID = ZoneId.of("Europe/Madrid");
    private static final LocalDate SPRING_FORWARD = LocalDate.of(2027, 3, 28);
    private static final LocalDate FALL_BACK = LocalDate.of(2027, 10, 31);

    @Test
    void intervalEntirelyInsideSkippedHourBecomesEmpty() {
        // 02:00–03:00 no existe: ambos extremos caen en la misma transición.
        assertThat(AvailabilityCore.toSpan(SPRING_FORWARD, new MinuteInterval(120, 180), MADRID)).isEmpty();
    }

    @Test
    void intervalEndingInSkippedHourResolvesToTransitionInstant() {
        // 01:30 CET = 00:30Z; 02:30 inexistente se resuelve a la transición 01:00Z.
        Span span = AvailabilityCore.toSpan(SPRING_FORWARD, new MinuteInterval(90, 150), MADRID).orElseThrow();
        assertThat(span.start()).isEqualTo(Instant.parse("2027-03-28T00:30:00Z"));
        assertThat(span.end()).isEqualTo(Instant.parse("2027-03-28T01:00:00Z"));
    }

    @Test
    void repeatedHourUsesFirstOccurrence() {
        // 02:00 aparece dos veces; se toma la primera (CEST, 00:00Z). 03:00 es CET (02:00Z).
        Span span = AvailabilityCore.toSpan(FALL_BACK, new MinuteInterval(120, 180), MADRID).orElseThrow();
        assertThat(span.start()).isEqualTo(Instant.parse("2027-10-31T00:00:00Z"));
        assertThat(span.end()).isEqualTo(Instant.parse("2027-10-31T02:00:00Z"));
    }

    @Test
    void mergeJoinsOverlappingAndContiguousSpans() {
        List<Span> merged = AvailabilityCore.merge(List.of(
                new Span(Instant.parse("2027-01-10T10:00:00Z"), Instant.parse("2027-01-10T12:00:00Z")),
                new Span(Instant.parse("2027-01-10T12:00:00Z"), Instant.parse("2027-01-10T13:00:00Z")),
                new Span(Instant.parse("2027-01-10T11:00:00Z"), Instant.parse("2027-01-10T11:30:00Z"))));
        assertThat(merged).containsExactly(
                new Span(Instant.parse("2027-01-10T10:00:00Z"), Instant.parse("2027-01-10T13:00:00Z")));
    }

    @Test
    void intersectKeepsOnlyCommonTime() {
        List<Span> a = List.of(new Span(Instant.parse("2027-01-10T10:00:00Z"), Instant.parse("2027-01-10T14:00:00Z")));
        List<Span> b = List.of(new Span(Instant.parse("2027-01-10T12:00:00Z"), Instant.parse("2027-01-10T16:00:00Z")));
        assertThat(AvailabilityCore.intersect(a, b)).containsExactly(
                new Span(Instant.parse("2027-01-10T12:00:00Z"), Instant.parse("2027-01-10T14:00:00Z")));
    }
}
