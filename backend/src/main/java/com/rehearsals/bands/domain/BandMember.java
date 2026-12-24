package com.rehearsals.bands.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import com.rehearsals.instruments.domain.Instrument;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import java.util.Collections;
import java.util.HashSet;
import java.util.Set;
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

    /** Prioridad del músico en este grupo: 1 alta, 2 media, 3 baja. */
    @Column(nullable = false)
    private int priority = 2;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "band_member_instruments", joinColumns = @JoinColumn(name = "member_id"))
    @Enumerated(EnumType.STRING)
    @Column(name = "instrument", nullable = false, length = 30)
    private Set<Instrument> instruments = new HashSet<>();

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

    /** Invitación pendiente de aceptar: no es miembro activo hasta que la acepta. */
    public static BandMember invited(UUID id, UUID bandId, UUID userId, Instant now) {
        BandMember member = new BandMember(id, bandId, userId, BandRole.MEMBER, now);
        member.status = MembershipStatus.INVITED;
        return member;
    }

    /** Vuelve a invitar a quien salió o fue expulsado: queda pendiente de aceptar. */
    public void invite(Instant now) {
        this.role = BandRole.MEMBER;
        this.status = MembershipStatus.INVITED;
        this.leftAt = null;
        this.updatedAt = now;
    }

    /** Acepta una invitación pendiente y pasa a ser miembro activo. */
    public void acceptInvite(Instant now) {
        this.status = MembershipStatus.ACTIVE;
        this.joinedAt = now;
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

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public int getPriority() {
        return priority;
    }

    public void changePriority(int newPriority, Instant now) {
        this.priority = newPriority;
        this.updatedAt = now;
    }

    public MembershipStatus getStatus() {
        return status;
    }

    public Instant getJoinedAt() {
        return joinedAt;
    }

    public Set<Instrument> getInstruments() {
        return Collections.unmodifiableSet(instruments);
    }

    public void replaceInstruments(Set<Instrument> newInstruments, Instant now) {
        instruments.clear();
        instruments.addAll(newInstruments);
        this.updatedAt = now;
    }

    /** Quita los instrumentos que ya no están en el perfil. */
    public void retainInstruments(Set<Instrument> allowed) {
        instruments.retainAll(allowed);
    }
}
