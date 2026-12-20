package com.rehearsals.availability.repository;

import com.rehearsals.availability.domain.AvailabilityRule;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import com.rehearsals.availability.domain.AvailabilityMode;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AvailabilityRuleRepository extends JpaRepository<AvailabilityRule, UUID> {

    List<AvailabilityRule> findByUserIdOrderByDayOfWeekAsc(UUID userId);

    Optional<AvailabilityRule> findByUserIdAndDayOfWeek(UUID userId, short dayOfWeek);

    List<AvailabilityRule> findByUserIdIn(java.util.Collection<UUID> userIds);

    long countByUserIdAndMode(UUID userId, AvailabilityMode mode);
}
