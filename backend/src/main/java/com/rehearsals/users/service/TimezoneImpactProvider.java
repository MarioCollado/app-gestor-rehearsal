package com.rehearsals.users.service;

import java.util.UUID;

public interface TimezoneImpactProvider {

    TimezoneImpact getImpact(UUID userId, String oldTimezone, String newTimezone);

    record TimezoneImpact(
            String oldTimezone,
            String newTimezone,
            int affectedWeeklyRules,
            int affectedOverrides) {

        public boolean hasAffectedData() {
            return affectedWeeklyRules > 0 || affectedOverrides > 0;
        }
    }
}
