package com.rehearsals.auth.repository;

import com.rehearsals.auth.domain.PasswordReset;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PasswordResetRepository extends JpaRepository<PasswordReset, UUID> {

    Optional<PasswordReset> findFirstByUserIdAndUsedAtIsNullOrderByCreatedAtDesc(UUID userId);

    @Modifying
    @Query("UPDATE PasswordReset p SET p.usedAt = :now WHERE p.userId = :userId AND p.usedAt IS NULL")
    int invalidateActive(@Param("userId") UUID userId, @Param("now") Instant now);
}
