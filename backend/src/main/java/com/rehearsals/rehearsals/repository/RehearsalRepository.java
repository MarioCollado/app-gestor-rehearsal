package com.rehearsals.rehearsals.repository;

import com.rehearsals.rehearsals.domain.Rehearsal;
import com.rehearsals.rehearsals.domain.RehearsalStatus;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RehearsalRepository extends JpaRepository<Rehearsal, UUID> {

    /** Bloqueo pesimista de la fila: responder, modificar y cancelar pasan por aquí. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from Rehearsal r where r.id = :id")
    Optional<Rehearsal> findByIdForUpdate(@Param("id") UUID id);

    List<Rehearsal> findByBandIdAndStatus(UUID bandId, RehearsalStatus status);

    List<Rehearsal> findByBandIdAndStartsAtBetweenOrderByStartsAtAsc(UUID bandId, Instant from, Instant to);
}
