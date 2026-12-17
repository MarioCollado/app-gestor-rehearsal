package com.rehearsals.users.service;

import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
public class NoOpTimezoneImpactProvider implements TimezoneImpactProvider {

    @Override
    public TimezoneImpact getImpact(UUID userId, String oldTimezone, String newTimezone) {
        return new TimezoneImpact(oldTimezone, newTimezone, 0, 0);
    }
}
