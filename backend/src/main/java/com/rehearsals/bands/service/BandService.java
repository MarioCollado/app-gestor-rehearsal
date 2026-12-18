package com.rehearsals.bands.service;

import com.rehearsals.bands.api.BandResponse;
import com.rehearsals.bands.api.CreateBandRequest;
import com.rehearsals.bands.api.MemberResponse;
import com.rehearsals.bands.domain.Band;
import com.rehearsals.bands.domain.BandMember;
import com.rehearsals.bands.domain.BandRole;
import com.rehearsals.bands.domain.MembershipStatus;
import com.rehearsals.bands.repository.BandMemberRepository;
import com.rehearsals.bands.repository.BandRepository;
import com.rehearsals.common.error.ApiProblemException;
import com.rehearsals.users.api.UserProfileResponse;
import com.rehearsals.users.service.UserService;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BandService {

    private static final int DEFAULT_MIN_REHEARSAL_MINUTES = 120;

    private final BandRepository bandRepository;
    private final BandMemberRepository memberRepository;
    private final BandAccess bandAccess;
    private final UserService userService;

    public BandService(
            BandRepository bandRepository,
            BandMemberRepository memberRepository,
            BandAccess bandAccess,
            UserService userService) {
        this.bandRepository = bandRepository;
        this.memberRepository = memberRepository;
        this.bandAccess = bandAccess;
        this.userService = userService;
    }

    @Transactional
    public BandResponse create(UUID userId, CreateBandRequest request) {
        UserService.validateTimezone(request.timezone().trim());
        int minMinutes = request.minRehearsalMinutes() == null
                ? DEFAULT_MIN_REHEARSAL_MINUTES
                : request.minRehearsalMinutes();
        validateMinRehearsalMinutes(minMinutes);

        Instant now = Instant.now();
        Band band = new Band(
                UUID.randomUUID(),
                request.name().trim(),
                request.timezone().trim(),
                minMinutes,
                userId,
                now);
        bandRepository.save(band);
        memberRepository.save(new BandMember(UUID.randomUUID(), band.getId(), userId, BandRole.OWNER, now));
        return BandResponse.of(band, BandRole.OWNER);
    }

    @Transactional(readOnly = true)
    public List<BandResponse> listMine(UUID userId) {
        List<BandMember> memberships = memberRepository.findByUserIdAndStatus(userId, MembershipStatus.ACTIVE);
        Map<UUID, BandRole> roleByBand = memberships.stream()
                .collect(java.util.stream.Collectors.toMap(BandMember::getBandId, BandMember::getRole));
        return bandRepository.findAllByIdInAndDeletedAtIsNull(roleByBand.keySet()).stream()
                .map(band -> BandResponse.of(band, roleByBand.get(band.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public BandResponse get(UUID bandId, UUID userId) {
        BandMember membership = bandAccess.requireActiveMember(bandId, userId);
        return BandResponse.of(loadActiveBand(bandId), membership.getRole());
    }

    @Transactional(readOnly = true)
    public List<MemberResponse> listMembers(UUID bandId, UUID userId) {
        bandAccess.requireActiveMember(bandId, userId);
        List<BandMember> members = memberRepository.findByBandIdAndStatusOrderByJoinedAtAsc(
                bandId, MembershipStatus.ACTIVE);
        Map<UUID, UserProfileResponse> profiles = userService.getProfiles(
                members.stream().map(BandMember::getUserId).toList());
        return members.stream()
                .map(member -> new MemberResponse(
                        member.getUserId(),
                        profiles.containsKey(member.getUserId())
                                ? profiles.get(member.getUserId()).displayName()
                                : "Usuario",
                        member.getRole(),
                        member.getJoinedAt()))
                .toList();
    }

    @Transactional
    public void leave(UUID bandId, UUID userId) {
        BandMember membership = bandAccess.requireActiveMember(bandId, userId);
        if (membership.getRole() == BandRole.OWNER) {
            throw new ApiProblemException(
                    HttpStatus.CONFLICT,
                    "owner-must-transfer",
                    "Owner must transfer ownership",
                    "OWNER_MUST_TRANSFER",
                    "The owner must transfer ownership before leaving the band.");
        }
        membership.leave(Instant.now());
    }

    Band loadActiveBand(UUID bandId) {
        return bandRepository.findByIdAndDeletedAtIsNull(bandId)
                .orElseThrow(() -> new ApiProblemException(
                        HttpStatus.NOT_FOUND,
                        "band-not-found",
                        "Band not found",
                        "BAND_NOT_FOUND",
                        "Band not found."));
    }

    static void validateMinRehearsalMinutes(int minutes) {
        if (minutes < 15 || minutes > 720 || minutes % 15 != 0) {
            throw new ApiProblemException(
                    HttpStatus.BAD_REQUEST,
                    "invalid-min-rehearsal-minutes",
                    "Invalid rehearsal duration",
                    "VALIDATION_ERROR",
                    "minRehearsalMinutes must be a multiple of 15 between 15 and 720.");
        }
    }
}
