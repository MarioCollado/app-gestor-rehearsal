package com.rehearsals.bands.domain;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.rehearsals.bands.api.PriorityRequest;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class BandMemberPriorityTest {

    private static final Instant NOW = Instant.parse("2026-12-24T10:00:00Z");
    private static final Instant LATER = Instant.parse("2026-12-25T10:00:00Z");
    private static final Validator VALIDATOR = Validation.buildDefaultValidatorFactory().getValidator();

    private static BandMember newMember() {
        return new BandMember(UUID.randomUUID(), UUID.randomUUID(), UUID.randomUUID(), BandRole.MEMBER, NOW);
    }

    @Test
    @DisplayName("normal: la prioridad por defecto es media (2)")
    void defaultPriorityIsMedium() {
        assertEquals(2, newMember().getPriority());
    }

    @Test
    @DisplayName("normal: cambiar la prioridad la actualiza y mueve updatedAt")
    void changePriorityUpdatesValueAndTimestamp() {
        BandMember member = newMember();
        member.changePriority(1, LATER);
        assertEquals(1, member.getPriority());
        assertEquals(LATER, member.getUpdatedAt());
    }

    @Test
    @DisplayName("límite: los extremos 1 y 3 son válidos")
    void boundaryValuesAreValid() {
        assertTrue(VALIDATOR.validate(new PriorityRequest(1)).isEmpty());
        assertTrue(VALIDATOR.validate(new PriorityRequest(3)).isEmpty());
    }

    @Test
    @DisplayName("límite: 0 y 4 se rechazan")
    void outOfRangeValuesAreRejected() {
        assertEquals(1, VALIDATOR.validate(new PriorityRequest(0)).size());
        assertEquals(1, VALIDATOR.validate(new PriorityRequest(4)).size());
    }
}
