package com.rehearsals.bands.service;

import com.rehearsals.bands.domain.BandMember;
import com.rehearsals.bands.domain.BandRole;
import com.rehearsals.bands.domain.MembershipStatus;
import com.rehearsals.bands.repository.BandMemberRepository;
import com.rehearsals.common.error.ApiProblemException;
import org.springframework.http.HttpStatus;
import java.util.UUID;
import org.springframework.stereotype.Component;

/** Comprobaciones de pertenencia y rol. Un no miembro recibe 404 para no revelar que el grupo existe. */
@Component
public class BandAccess {

    private final BandMemberRepository memberRepository;

    public BandAccess(BandMemberRepository memberRepository) {
        this.memberRepository = memberRepository;
    }

    public BandMember requireActiveMember(UUID bandId, UUID userId) {
        return memberRepository.findByBandIdAndUserId(bandId, userId)
                .filter(member -> member.getStatus() == MembershipStatus.ACTIVE)
                .orElseThrow(() -> new ApiProblemException(
                        HttpStatus.NOT_FOUND,
                        "band-not-found",
                        "Band not found",
                        "BAND_NOT_FOUND",
                        "Band not found."));
    }

    public BandMember requireAdmin(UUID bandId, UUID userId) {
        BandMember member = requireActiveMember(bandId, userId);
        if (member.getRole() == BandRole.MEMBER) {
            throw new ApiProblemException(
                    HttpStatus.FORBIDDEN,
                    "forbidden-role",
                    "Forbidden",
                    "FORBIDDEN_ROLE",
                    "This action requires ADMIN or OWNER role.");
        }
        return member;
    }
}
