package com.rehearsals.rehearsals.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "rehearsal_responses")
public class RehearsalResponse {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "rehearsal_id", nullable = false)
    private Rehearsal rehearsal;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private ParticipantResponse status;

    @Column(name = "responded_at")
    private Instant respondedAt;

    @Column(name = "removed_at")
    private Instant removedAt;

    protected RehearsalResponse() {
    }

    RehearsalResponse(UUID id, Rehearsal rehearsal, UUID userId) {
        this.id = id;
        this.rehearsal = rehearsal;
        this.userId = userId;
        this.status = ParticipantResponse.PENDING;
    }

    public void respond(ParticipantResponse newStatus, Instant now) {
        this.status = newStatus;
        this.respondedAt = now;
    }

    public void reset() {
        this.status = ParticipantResponse.PENDING;
        this.respondedAt = null;
    }

    public void markRemoved(Instant now) {
        this.removedAt = now;
    }

    public boolean isActive() {
        return removedAt == null;
    }

    public Rehearsal getRehearsal() {
        return rehearsal;
    }

    public UUID getUserId() {
        return userId;
    }

    public ParticipantResponse getStatus() {
        return status;
    }

    public Instant getRemovedAt() {
        return removedAt;
    }
}
