package com.rehearsals.auth.repository;

import com.rehearsals.auth.domain.RefreshToken;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, UUID> {

    Optional<RefreshToken> findByTokenHash(String tokenHash);

    @Modifying
    @Query("""
            UPDATE RefreshToken r
            SET r.revokedAt = :now, r.updatedAt = :now
            WHERE r.familyId = :familyId AND r.revokedAt IS NULL
            """)
    int revokeFamily(@Param("familyId") UUID familyId, @Param("now") Instant now);

    @Modifying
    @Query("""
            UPDATE RefreshToken r
            SET r.revokedAt = :now, r.replacedBy = :replacedBy, r.updatedAt = :now
            WHERE r.id = :id AND r.revokedAt IS NULL AND r.replacedBy IS NULL
            """)
    int markRotatedIfActive(@Param("id") UUID id, @Param("replacedBy") UUID replacedBy, @Param("now") Instant now);

    @Modifying
    @Query("""
            UPDATE RefreshToken r
            SET r.revokedAt = :now, r.updatedAt = :now
            WHERE r.userId = :userId AND r.revokedAt IS NULL
            """)
    int revokeAllForUser(@Param("userId") UUID userId, @Param("now") Instant now);
}
