package com.rehearsals.availability.domain;

import com.rehearsals.availability.domain.AvailabilityCore.MinuteInterval;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "availability_intervals")
public class AvailabilityInterval {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "rule_id")
    private AvailabilityRule rule;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "override_id")
    private AvailabilityOverride override;

    @Column(name = "start_minute", nullable = false)
    private short startMinute;

    @Column(name = "end_minute", nullable = false)
    private short endMinute;

    protected AvailabilityInterval() {
    }

    AvailabilityInterval(UUID id, AvailabilityRule rule, AvailabilityOverride override, MinuteInterval span) {
        this.id = id;
        this.rule = rule;
        this.override = override;
        this.startMinute = (short) span.startMinute();
        this.endMinute = (short) span.endMinute();
    }

    public int getStartMinute() {
        return startMinute;
    }

    public int getEndMinute() {
        return endMinute;
    }
}
