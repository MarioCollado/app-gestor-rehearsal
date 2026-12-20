package com.rehearsals.availability.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.rehearsals.availability.domain.AvailabilityMode;
import com.rehearsals.availability.repository.AvailabilityOverrideRepository;
import com.rehearsals.availability.repository.AvailabilityRuleRepository;
import com.rehearsals.users.service.TimezoneImpactProvider.TimezoneImpact;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class AvailabilityTimezoneImpactProviderTest {

    @Test
    void countsOnlyIntervalRulesAndOverrides() {
        UUID userId = UUID.randomUUID();
        AvailabilityRuleRepository rules = mock(AvailabilityRuleRepository.class);
        AvailabilityOverrideRepository overrides = mock(AvailabilityOverrideRepository.class);
        when(rules.countByUserIdAndMode(eq(userId), eq(AvailabilityMode.INTERVALS))).thenReturn(4L);
        when(overrides.countByUserIdAndMode(eq(userId), eq(AvailabilityMode.INTERVALS))).thenReturn(2L);

        TimezoneImpact impact = new AvailabilityTimezoneImpactProvider(rules, overrides)
                .getImpact(userId, "Europe/Madrid", "America/New_York");

        assertThat(impact.affectedWeeklyRules()).isEqualTo(4);
        assertThat(impact.affectedOverrides()).isEqualTo(2);
        assertThat(impact.hasAffectedData()).isTrue();
    }

    @Test
    void noIntervalDataMeansNoImpact() {
        AvailabilityRuleRepository rules = mock(AvailabilityRuleRepository.class);
        AvailabilityOverrideRepository overrides = mock(AvailabilityOverrideRepository.class);
        when(rules.countByUserIdAndMode(any(), any())).thenReturn(0L);
        when(overrides.countByUserIdAndMode(any(), any())).thenReturn(0L);

        TimezoneImpact impact = new AvailabilityTimezoneImpactProvider(rules, overrides)
                .getImpact(UUID.randomUUID(), "Europe/Madrid", "America/New_York");

        assertThat(impact.hasAffectedData()).isFalse();
    }
}
