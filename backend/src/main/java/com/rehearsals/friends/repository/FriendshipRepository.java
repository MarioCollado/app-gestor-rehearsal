package com.rehearsals.friends.repository;

import com.rehearsals.friends.domain.Friendship;
import com.rehearsals.friends.domain.FriendshipId;
import com.rehearsals.friends.domain.FriendshipStatus;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FriendshipRepository extends JpaRepository<Friendship, FriendshipId> {

    /** Relaciones en un estado en las que el usuario participa, en cualquier sentido. */
    @Query("""
            select f from Friendship f
             where f.status = :status
               and (f.id.requesterId = :userId or f.id.addresseeId = :userId)
            """)
    List<Friendship> findInvolving(@Param("userId") UUID userId, @Param("status") FriendshipStatus status);

    /** Solicitudes pendientes que el usuario ha recibido. */
    @Query("""
            select f from Friendship f
             where f.status = com.rehearsals.friends.domain.FriendshipStatus.PENDING
               and f.id.addresseeId = :userId
            """)
    List<Friendship> findIncomingPending(@Param("userId") UUID userId);

    /** Solicitudes pendientes que el usuario ha enviado. */
    @Query("""
            select f from Friendship f
             where f.status = com.rehearsals.friends.domain.FriendshipStatus.PENDING
               and f.id.requesterId = :userId
            """)
    List<Friendship> findOutgoingPending(@Param("userId") UUID userId);

    @Query("""
            select f from Friendship f
             where (f.id.requesterId = :a and f.id.addresseeId = :b)
                or (f.id.requesterId = :b and f.id.addresseeId = :a)
            """)
    Optional<Friendship> findBetween(@Param("a") UUID a, @Param("b") UUID b);

    @Modifying
    @Query("delete from Friendship f where f.id.requesterId = :userId or f.id.addresseeId = :userId")
    int deleteInvolving(@Param("userId") UUID userId);
}
