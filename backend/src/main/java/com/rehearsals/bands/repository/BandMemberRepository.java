package com.rehearsals.bands.repository;

import com.rehearsals.bands.domain.BandMember;
import com.rehearsals.bands.domain.MembershipStatus;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BandMemberRepository extends JpaRepository<BandMember, UUID> {

    Optional<BandMember> findByBandIdAndUserId(UUID bandId, UUID userId);

    List<BandMember> findByUserIdAndStatus(UUID userId, MembershipStatus status);

    List<BandMember> findByBandIdAndStatusOrderByJoinedAtAsc(UUID bandId, MembershipStatus status);
}
