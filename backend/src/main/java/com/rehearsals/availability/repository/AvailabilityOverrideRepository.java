package com.rehearsals.availability.repository;

import com.rehearsals.availability.domain.AvailabilityOverride;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AvailabilityOverrideRepository extends JpaRepository<AvailabilityOverride, UUID> {

    List<AvailabilityOverride> findByUserIdAndDateBetweenOrderByDateAsc(UUID userId, LocalDate from, LocalDate to);

    Optional<AvailabilityOverride> findByUserIdAndDate(UUID userId, LocalDate date);
}
