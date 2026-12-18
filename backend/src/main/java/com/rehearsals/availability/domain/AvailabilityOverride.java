package com.rehearsals.availability.domain;

import com.rehearsals.availability.domain.AvailabilityCore.MinuteInterval;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "availability_overrides")
public class AvailabilityOverride {

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "date", nullable = false)
    private LocalDate date;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private AvailabilityMode mode;

    @OneToMany(mappedBy = "override", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<AvailabilityInterval> intervals = new ArrayList<>();

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected AvailabilityOverride() {
    }

    public AvailabilityOverride(UUID id, UUID userId, LocalDate date, Instant now) {
        this.id = id;
        this.userId = userId;
        this.date = date;
        this.mode = AvailabilityMode.UNAVAILABLE;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public void replace(AvailabilityMode newMode, List<MinuteInterval> spans, Instant now) {
        this.mode = newMode;
        this.intervals.clear();
        for (MinuteInterval span : spans) {
            this.intervals.add(new AvailabilityInterval(UUID.randomUUID(), null, this, span));
        }
        this.updatedAt = now;
    }

    public UUID getId() {
        return id;
    }

    public UUID getUserId() {
        return userId;
    }

    public LocalDate getDate() {
        return date;
    }

    public AvailabilityMode getMode() {
        return mode;
    }

    public List<AvailabilityInterval> getIntervals() {
        return intervals;
    }
}
