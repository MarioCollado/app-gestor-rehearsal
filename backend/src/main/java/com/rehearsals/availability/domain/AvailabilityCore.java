package com.rehearsals.availability.domain;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.zone.ZoneOffsetTransition;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/**
 * Núcleo puro de disponibilidad: sin Spring ni JPA. Los errores se lanzan como
 * IllegalArgumentException con un código estable; el servicio los traduce a la API.
 */
public final class AvailabilityCore {

    public static final int MINUTES_PER_DAY = 1440;
    public static final int STEP_MINUTES = 15;

    private AvailabilityCore() {
    }

    public record MinuteInterval(int startMinute, int endMinute) {
    }

    public record Span(Instant start, Instant end) {
    }

    /** Valida y normaliza (ordena y fusiona adyacentes). Un solape se rechaza. */
    public static List<MinuteInterval> normalize(AvailabilityMode mode, List<MinuteInterval> input) {
        if (mode != AvailabilityMode.INTERVALS) {
            if (!input.isEmpty()) {
                throw new IllegalArgumentException("INTERVALS_NOT_ALLOWED");
            }
            return List.of();
        }
        if (input.isEmpty()) {
            throw new IllegalArgumentException("INTERVALS_REQUIRED");
        }
        for (MinuteInterval interval : input) {
            if (interval.startMinute() < 0
                    || interval.endMinute() > MINUTES_PER_DAY
                    || interval.startMinute() >= interval.endMinute()
                    || interval.startMinute() % STEP_MINUTES != 0
                    || interval.endMinute() % STEP_MINUTES != 0) {
                throw new IllegalArgumentException("INVALID_INTERVAL");
            }
        }

        List<MinuteInterval> sorted = new ArrayList<>(input);
        sorted.sort(Comparator.comparingInt(MinuteInterval::startMinute));

        List<MinuteInterval> merged = new ArrayList<>();
        for (MinuteInterval interval : sorted) {
            if (merged.isEmpty()) {
                merged.add(interval);
                continue;
            }
            MinuteInterval last = merged.get(merged.size() - 1);
            if (interval.startMinute() < last.endMinute()) {
                throw new IllegalArgumentException("OVERLAPPING_INTERVALS");
            }
            if (interval.startMinute() == last.endMinute()) {
                merged.set(merged.size() - 1, new MinuteInterval(last.startMinute(), interval.endMinute()));
            } else {
                merged.add(interval);
            }
        }
        return merged;
    }

    /**
     * Convierte un intervalo en minutos locales a instantes reales.
     * Hora inexistente (salto): el extremo se resuelve al instante de la transición.
     * Hora duplicada (retroceso): se toma la primera ocurrencia (offset más temprano).
     * Devuelve empty si el intervalo queda de duración cero.
     */
    public static Optional<Span> toSpan(LocalDate date, MinuteInterval interval, ZoneId zone) {
        Instant start = instantOf(date, interval.startMinute(), zone);
        Instant end = instantOf(date, interval.endMinute(), zone);
        return end.isAfter(start) ? Optional.of(new Span(start, end)) : Optional.empty();
    }

    /** Ordena y fusiona franjas que se solapan o son contiguas. */
    public static List<Span> merge(List<Span> spans) {
        List<Span> sorted = new ArrayList<>(spans);
        sorted.sort(Comparator.comparing(Span::start));
        List<Span> merged = new ArrayList<>();
        for (Span span : sorted) {
            if (!merged.isEmpty() && !span.start().isAfter(merged.get(merged.size() - 1).end())) {
                Span last = merged.get(merged.size() - 1);
                Instant end = span.end().isAfter(last.end()) ? span.end() : last.end();
                merged.set(merged.size() - 1, new Span(last.start(), end));
            } else {
                merged.add(span);
            }
        }
        return merged;
    }

    /** Intersección de dos listas ya fusionadas (ordenadas y sin solapes). */
    public static List<Span> intersect(List<Span> a, List<Span> b) {
        List<Span> out = new ArrayList<>();
        int i = 0;
        int j = 0;
        while (i < a.size() && j < b.size()) {
            Span x = a.get(i);
            Span y = b.get(j);
            Instant start = x.start().isAfter(y.start()) ? x.start() : y.start();
            Instant end = x.end().isBefore(y.end()) ? x.end() : y.end();
            if (end.isAfter(start)) {
                out.add(new Span(start, end));
            }
            if (x.end().isBefore(y.end())) {
                i++;
            } else {
                j++;
            }
        }
        return out;
    }

    static Instant instantOf(LocalDate date, int minute, ZoneId zone) {
        LocalDateTime local = date.atStartOfDay().plusMinutes(minute);
        var rules = zone.getRules();
        List<ZoneOffset> offsets = rules.getValidOffsets(local);
        if (!offsets.isEmpty()) {
            return offsets.stream()
                    .map(local::toInstant)
                    .min(Comparator.naturalOrder())
                    .orElseThrow();
        }
        ZoneOffsetTransition gap = rules.getTransition(local);
        return gap.getInstant();
    }
}
