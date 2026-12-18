package com.rehearsals.rehearsals.repository;

import com.rehearsals.rehearsals.domain.RehearsalResponse;
import com.rehearsals.rehearsals.domain.RehearsalStatus;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RehearsalResponseRepository extends JpaRepository<RehearsalResponse, UUID> {

    /** Participantes con otro ensayo CONFIRMED que se solapa con la franja dada. */
    @Query("""
            select rr.userId from RehearsalResponse rr
             where rr.userId in :userIds
               and rr.removedAt is null
               and rr.rehearsal.status = :status
               and rr.rehearsal.startsAt < :endsAt
               and rr.rehearsal.endsAt > :startsAt
            """)
    List<UUID> findConflictingUserIds(
            @Param("userIds") Collection<UUID> userIds,
            @Param("status") RehearsalStatus status,
            @Param("startsAt") Instant startsAt,
            @Param("endsAt") Instant endsAt);
}
