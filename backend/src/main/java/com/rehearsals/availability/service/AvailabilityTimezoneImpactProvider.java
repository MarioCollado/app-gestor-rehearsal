package com.rehearsals.availability.service;

import com.rehearsals.availability.domain.AvailabilityMode;
import com.rehearsals.availability.repository.AvailabilityOverrideRepository;
import com.rehearsals.availability.repository.AvailabilityRuleRepository;
import com.rehearsals.users.service.TimezoneImpactProvider;
import java.util.UUID;
import org.springframework.stereotype.Component;

/**
 * Solo las reglas y excepciones en modo INTERVALS cambian de significado con la zona horaria:
 * sus franjas son horas locales. ALL_DAY y UNAVAILABLE se refieren a días locales y no se reinterpretan.
 */
@Component
public class AvailabilityTimezoneImpactProvider implements TimezoneImpactProvider {

    private final AvailabilityRuleRepository ruleRepository;
    private final AvailabilityOverrideRepository overrideRepository;

    public AvailabilityTimezoneImpactProvider(
            AvailabilityRuleRepository ruleRepository,
            AvailabilityOverrideRepository overrideRepository) {
        this.ruleRepository = ruleRepository;
        this.overrideRepository = overrideRepository;
    }

    @Override
    public TimezoneImpact getImpact(UUID userId, String oldTimezone, String newTimezone) {
        int rules = Math.toIntExact(ruleRepository.countByUserIdAndMode(userId, AvailabilityMode.INTERVALS));
        int overrides = Math.toIntExact(overrideRepository.countByUserIdAndMode(userId, AvailabilityMode.INTERVALS));
        return new TimezoneImpact(oldTimezone, newTimezone, rules, overrides);
    }
}
