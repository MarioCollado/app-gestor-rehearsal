package com.rehearsals.bands.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "band_members")
public class BandMember {

    @Id
    private UUID id;

    @Column(name = "band_id", nullable = false)
    private UUID bandId;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private BandRole role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private MembershipStatus status;

    @Column(name = "joined_at", nullable = false)
    private Instant joinedAt;

    @Column(name = "left_at")
    private Instant leftAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected BandMember() {
    }

    public BandMember(UUID id, UUID bandId, UUID userId, BandRole role, Instant now) {
        this.id = id;
        this.bandId = bandId;
        this.userId = userId;
        this.role = role;
        this.status = MembershipStatus.ACTIVE;
        this.joinedAt = now;
        this.createdAt = now;
        this.updatedAt = now;
    }

    /** Reactiva una membresía previa (LEFT o REMOVED) como MEMBER. */
    public void rejoin(Instant now) {
        this.role = BandRole.MEMBER;
        this.status = MembershipStatus.ACTIVE;
        this.joinedAt = now;
        this.leftAt = null;
        this.updatedAt = now;
    }

    public void leave(Instant now) {
        this.status = MembershipStatus.LEFT;
        this.leftAt = now;
        this.updatedAt = now;
    }

    public void changeRole(BandRole newRole, Instant now) {
        this.role = newRole;
        this.updatedAt = now;
    }

    public void remove(Instant now) {
        this.status = MembershipStatus.REMOVED;
        this.leftAt = now;
        this.updatedAt = now;
    }

    public UUID getBandId() {
        return bandId;
    }

    public UUID getUserId() {
        return userId;
    }

    public BandRole getRole() {
        return role;
    }

    public MembershipStatus getStatus() {
        return status;
    }

    public Instant getJoinedAt() {
        return joinedAt;
    }
}
