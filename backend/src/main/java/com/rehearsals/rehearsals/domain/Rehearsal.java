package com.rehearsals.rehearsals.domain;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Entity
@Table(name = "rehearsals")
public class Rehearsal {

    @Id
    private UUID id;

    @Column(name = "band_id", nullable = false)
    private UUID bandId;

    @Column(name = "created_by", nullable = false)
    private UUID createdBy;

    @Column(name = "starts_at", nullable = false)
    private Instant startsAt;

    @Column(name = "ends_at", nullable = false)
    private Instant endsAt;

    @Column(length = 120)
    private String location;

    @Column(length = 2000)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private RehearsalStatus status;

    @Column(name = "confirmed_at")
    private Instant confirmedAt;

    @Column(name = "cancelled_at")
    private Instant cancelledAt;

    @Column(name = "cancelled_by")
    private UUID cancelledBy;

    @Version
    @Column(nullable = false)
    private long version;

    @OneToMany(mappedBy = "rehearsal", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<RehearsalResponse> responses = new ArrayList<>();

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Rehearsal() {
    }

    public Rehearsal(UUID id, UUID bandId, UUID createdBy, Instant startsAt, Instant endsAt,
            String location, String description, Instant now) {
        this.id = id;
        this.bandId = bandId;
        this.createdBy = createdBy;
        this.startsAt = startsAt;
        this.endsAt = endsAt;
        this.location = location;
        this.description = description;
        this.status = RehearsalStatus.PROPOSED;
        this.createdAt = now;
        this.updatedAt = now;
    }

    /** Fotografía: cada participante activo recibe una respuesta PENDING al proponer. */
    public void addParticipant(UUID userId) {
        responses.add(new RehearsalResponse(UUID.randomUUID(), this, userId));
    }

    public Optional<RehearsalResponse> responseOf(UUID userId) {
        return responses.stream().filter(r -> r.getUserId().equals(userId)).findFirst();
    }

    public List<RehearsalResponse> activeResponses() {
        return responses.stream().filter(RehearsalResponse::isActive).toList();
    }

    /** Cambio de fecha u hora: todas las respuestas vuelven a PENDING y el ensayo a PROPOSED. */
    public void reschedule(Instant newStart, Instant newEnd, Instant now) {
        this.startsAt = newStart;
        this.endsAt = newEnd;
        this.status = RehearsalStatus.PROPOSED;
        this.confirmedAt = null;
        this.updatedAt = now;
        this.responses.forEach(RehearsalResponse::reset);
    }

    /** Lugar o descripción: se guardan sin reiniciar respuestas. */
    public void updateDetails(String newLocation, String newDescription, Instant now) {
        this.location = newLocation;
        this.description = newDescription;
        this.updatedAt = now;
    }

    public void confirm(Instant now) {
        this.status = RehearsalStatus.CONFIRMED;
        this.confirmedAt = now;
        this.updatedAt = now;
    }

    public void cancel(UUID by, Instant now) {
        this.status = RehearsalStatus.CANCELLED;
        this.cancelledAt = now;
        this.cancelledBy = by;
        this.updatedAt = now;
    }

    public UUID getId() {
        return id;
    }

    public UUID getBandId() {
        return bandId;
    }

    public UUID getCreatedBy() {
        return createdBy;
    }

    public Instant getStartsAt() {
        return startsAt;
    }

    public Instant getEndsAt() {
        return endsAt;
    }

    public String getLocation() {
        return location;
    }

    public String getDescription() {
        return description;
    }

    public RehearsalStatus getStatus() {
        return status;
    }

    public long getVersion() {
        return version;
    }

    public List<RehearsalResponse> getResponses() {
        return responses;
    }
}
