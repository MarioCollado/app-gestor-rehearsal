package com.rehearsals.bands.repository;

import com.rehearsals.bands.domain.BandMember;
import com.rehearsals.bands.domain.MembershipStatus;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BandMemberRepository extends JpaRepository<BandMember, UUID> {

    Optional<BandMember> findByBandIdAndUserId(UUID bandId, UUID userId);

    List<BandMember> findByUserIdAndStatus(UUID userId, MembershipStatus status);

    List<BandMember> findByBandIdAndStatusOrderByJoinedAtAsc(UUID bandId, MembershipStatus status);

    /** Cuántos grupos tienen a ambos usuarios activos. */
    @Query("""
            select count(m) from BandMember m, BandMember other
             where m.bandId = other.bandId
               and m.userId = :userId
               and other.userId = :otherUserId
               and m.status = :status
               and other.status = :status
            """)
    long countSharedActiveBands(
            @Param("userId") UUID userId,
            @Param("otherUserId") UUID otherUserId,
            @Param("status") MembershipStatus status);
}
