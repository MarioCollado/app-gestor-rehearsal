package com.rehearsals.availability.repository;

import com.rehearsals.availability.domain.AvailabilityOverride;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import com.rehearsals.availability.domain.AvailabilityMode;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AvailabilityOverrideRepository extends JpaRepository<AvailabilityOverride, UUID> {

    List<AvailabilityOverride> findByUserIdAndDateBetweenOrderByDateAsc(UUID userId, LocalDate from, LocalDate to);

    Optional<AvailabilityOverride> findByUserIdAndDate(UUID userId, LocalDate date);

    List<AvailabilityOverride> findByUserIdInAndDateBetween(
            java.util.Collection<UUID> userIds, LocalDate from, LocalDate to);

    long countByUserIdAndMode(UUID userId, AvailabilityMode mode);
}
