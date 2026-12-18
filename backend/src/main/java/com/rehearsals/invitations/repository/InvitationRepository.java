package com.rehearsals.invitations.repository;

import com.rehearsals.invitations.domain.Invitation;
import com.rehearsals.invitations.domain.InvitationStatus;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface InvitationRepository extends JpaRepository<Invitation, UUID> {

    Optional<Invitation> findByCodeHash(String codeHash);

    long countByBandIdAndStatusAndExpiresAtAfter(UUID bandId, InvitationStatus status, Instant now);

    /**
     * Consumo atómico: solo una petición puede pasar una invitación de PENDING a ACCEPTED.
     * Devuelve 0 si ya fue usada, revocada o caducó entre la lectura y la escritura.
     */
    @Modifying
    @Query("""
            UPDATE Invitation i
               SET i.status = com.rehearsals.invitations.domain.InvitationStatus.ACCEPTED,
                   i.acceptedBy = :userId,
                   i.acceptedAt = :now,
                   i.updatedAt = :now
             WHERE i.id = :id
               AND i.status = com.rehearsals.invitations.domain.InvitationStatus.PENDING
               AND i.expiresAt > :now
            """)
    int consumeIfPending(@Param("id") UUID id, @Param("userId") UUID userId, @Param("now") Instant now);
}
