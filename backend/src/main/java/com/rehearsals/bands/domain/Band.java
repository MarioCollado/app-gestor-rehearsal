package com.rehearsals.bands.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "bands")
public class Band {

    @Id
    private UUID id;

    @Column(nullable = false, length = 80)
    private String name;

    @Column(nullable = false, length = 64)
    private String timezone;

    @Column(name = "min_rehearsal_minutes", nullable = false)
    private short minRehearsalMinutes;

    @Column(name = "created_by", nullable = false)
    private UUID createdBy;

    @Column(name = "color_key", nullable = false, length = 16)
    private String colorKey = "LILA";

    @Column(name = "deleted_at")
    private Instant deletedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Band() {
    }

    public Band(UUID id, String name, String timezone, int minRehearsalMinutes, UUID createdBy, Instant now) {
        this.id = id;
        this.name = name;
        this.timezone = timezone;
        this.minRehearsalMinutes = (short) minRehearsalMinutes;
        this.createdBy = createdBy;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public void update(String newName, String newTimezone, Integer newMinMinutes, Instant now) {
        if (newName != null) {
            this.name = newName;
        }
        if (newTimezone != null) {
            this.timezone = newTimezone;
        }
        if (newMinMinutes != null) {
            this.minRehearsalMinutes = newMinMinutes.shortValue();
        }
        this.updatedAt = now;
    }

    /** Color compartido del grupo. Valores permitidos: LILA, AZUL, ROSA, NARANJA, TURQUESA. */
    public void changeColor(String newColorKey, Instant now) {
        this.colorKey = newColorKey;
        this.updatedAt = now;
    }

    public String getColorKey() {
        return colorKey;
    }

    public void softDelete(Instant now) {
        this.deletedAt = now;
        this.updatedAt = now;
    }

    public UUID getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getTimezone() {
        return timezone;
    }

    public int getMinRehearsalMinutes() {
        return minRehearsalMinutes;
    }

    public Instant getDeletedAt() {
        return deletedAt;
    }
}
