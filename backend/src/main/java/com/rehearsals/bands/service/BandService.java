package com.rehearsals.bands.service;

import com.rehearsals.bands.api.BandOfferResponse;
import com.rehearsals.bands.api.BandResponse;
import com.rehearsals.bands.api.CreateBandRequest;
import com.rehearsals.bands.api.MemberResponse;
import com.rehearsals.bands.api.UpdateBandRequest;
import com.rehearsals.bands.domain.Band;
import com.rehearsals.bands.domain.BandMember;
import com.rehearsals.bands.domain.BandRole;
import com.rehearsals.bands.domain.MembershipStatus;
import com.rehearsals.bands.repository.BandMemberRepository;
import com.rehearsals.bands.repository.BandRepository;
import com.rehearsals.bands.event.MemberLeftBand;
import com.rehearsals.common.error.ApiProblemException;
import com.rehearsals.friends.service.FriendService;
import com.rehearsals.users.api.UserProfileResponse;
import com.rehearsals.users.service.UserService;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BandService {

    private static final int DEFAULT_MIN_REHEARSAL_MINUTES = 120;

    private final BandRepository bandRepository;
    private final BandMemberRepository memberRepository;
    private final BandAccess bandAccess;
    private final UserService userService;
    private final ApplicationEventPublisher eventPublisher;
    private final FriendService friendService;
    private final com.rehearsals.notifications.service.NotificationService notifications;

    public BandService(
            BandRepository bandRepository,
            BandMemberRepository memberRepository,
            BandAccess bandAccess,
            UserService userService,
            ApplicationEventPublisher eventPublisher,
            FriendService friendService,
            com.rehearsals.notifications.service.NotificationService notifications) {
        this.notifications = notifications;
        this.friendService = friendService;
        this.bandRepository = bandRepository;
        this.memberRepository = memberRepository;
        this.bandAccess = bandAccess;
        this.userService = userService;
        this.eventPublisher = eventPublisher;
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
        band.changeColor(request.colorKey() == null ? "LILA" : request.colorKey(), now);
        bandRepository.save(band);
        memberRepository.save(new BandMember(UUID.randomUUID(), band.getId(), userId, BandRole.OWNER, now));

        // Amigos aceptados añadidos al crear el grupo quedan invitados hasta que aceptan.
        List<UUID> friendIds = request.friendIds() == null
                ? List.of()
                : request.friendIds().stream().distinct().filter(id -> !id.equals(userId)).toList();
        if (!friendIds.isEmpty()) {
            friendService.requireAcceptedFriends(userId, friendIds);
            for (UUID friendId : friendIds) {
                memberRepository.save(BandMember.invited(UUID.randomUUID(), band.getId(), friendId, now));
                notifications.notify(java.util.List.of(friendId),
                        com.rehearsals.notifications.domain.NotificationType.BAND_INVITATION,
                        java.util.Map.of("bandId", band.getId(), "bandName", band.getName(),
                                "userId", userId, "name", displayName(userId)));
            }
        }
        return BandResponse.of(band, BandRole.OWNER);
    }

    @Transactional(readOnly = true)
    public List<BandOfferResponse> offers(UUID userId) {
        List<BandMember> invites = memberRepository.findByUserIdAndStatus(userId, MembershipStatus.INVITED);
        Map<UUID, Band> bands = bandRepository.findAllByIdInAndDeletedAtIsNull(
                        invites.stream().map(BandMember::getBandId).toList()).stream()
                .collect(java.util.stream.Collectors.toMap(Band::getId, b -> b));
        return invites.stream()
                .filter(m -> bands.containsKey(m.getBandId()))
                .map(m -> new BandOfferResponse(m.getBandId(), bands.get(m.getBandId()).getName(), m.getJoinedAt()))
                .toList();
    }

    /** Invita a amigos aceptados a un grupo existente. Solo OWNER y ADMIN. */
    @Transactional
    public void inviteFriends(UUID bandId, UUID actorId, List<UUID> userIds) {
        bandAccess.requireAdmin(bandId, actorId);
        List<UUID> ids = userIds.stream().distinct().filter(id -> !id.equals(actorId)).toList();
        friendService.requireAcceptedFriends(actorId, ids);
        Instant now = Instant.now();
        for (UUID id : ids) {
            memberRepository.findByBandIdAndUserId(bandId, id).ifPresentOrElse(
                    existing -> {
                        if (existing.getStatus() == MembershipStatus.LEFT
                                || existing.getStatus() == MembershipStatus.REMOVED) {
                            existing.invite(now);
                        }
                    },
                    () -> memberRepository.save(BandMember.invited(UUID.randomUUID(), bandId, id, now)));
        }
        String bandName = bandRepository.findById(bandId).map(b -> b.getName()).orElse("un grupo");
        for (UUID id : ids) {
            memberRepository.findByBandIdAndUserId(bandId, id)
                    .filter(m -> m.getStatus() == MembershipStatus.INVITED)
                    .ifPresent(m -> notifications.notify(java.util.List.of(id),
                            com.rehearsals.notifications.domain.NotificationType.BAND_INVITATION,
                            java.util.Map.of("bandId", bandId, "bandName", bandName,
                                    "userId", actorId, "name", displayName(actorId))));
        }
    }

    @Transactional
    public void acceptOffer(UUID bandId, UUID userId) {
        BandMember invite = findInvite(bandId, userId);
        invite.acceptInvite(Instant.now());
    }

    @Transactional
    public void declineOffer(UUID bandId, UUID userId) {
        memberRepository.delete(findInvite(bandId, userId));
    }

    private BandMember findInvite(UUID bandId, UUID userId) {
        return memberRepository.findByBandIdAndUserId(bandId, userId)
                .filter(m -> m.getStatus() == MembershipStatus.INVITED)
                .orElseThrow(() -> new ApiProblemException(
                        HttpStatus.NOT_FOUND, "band-offer-not-found", "Not found",
                        "BAND_OFFER_NOT_FOUND", "No tienes ninguna invitación pendiente para ese grupo."));
    }

    @Transactional(readOnly = true)
    public List<BandResponse> listMine(UUID userId) {
        List<BandMember> memberships = memberRepository.findByUserIdAndStatus(userId, MembershipStatus.ACTIVE);
        Map<UUID, BandRole> roleByBand = memberships.stream()
                .collect(java.util.stream.Collectors.toMap(BandMember::getBandId, BandMember::getRole));
        Map<UUID, Integer> priorityByBand = memberships.stream()
                .collect(java.util.stream.Collectors.toMap(BandMember::getBandId, BandMember::getPriority));
        return bandRepository.findAllByIdInAndDeletedAtIsNull(roleByBand.keySet()).stream()
                .map(band -> BandResponse.of(band, roleByBand.get(band.getId()),
                        priorityByBand.getOrDefault(band.getId(), 2)))
                .toList();
    }

    @Transactional(readOnly = true)
    public BandResponse get(UUID bandId, UUID userId) {
        BandMember membership = bandAccess.requireActiveMember(bandId, userId);
        return BandResponse.of(loadActiveBand(bandId), membership.getRole(), membership.getPriority());
    }

    /** Cambia el color compartido del grupo. Solo OWNER o ADMIN. */
    @Transactional
    public void changeColor(UUID bandId, UUID actorId, String colorKey) {
        bandAccess.requireAdmin(bandId, actorId);
        loadActiveBand(bandId).changeColor(colorKey, Instant.now());
    }

    @Transactional
    public void changeMyPriority(UUID bandId, UUID userId, int priority) {
        BandMember membership = bandAccess.requireActiveMember(bandId, userId);
        membership.changePriority(priority, Instant.now());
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
                        member.getJoinedAt(),
                        profiles.containsKey(member.getUserId())
                                ? profiles.get(member.getUserId()).avatarUpdatedAt()
                                : null,
                        member.getInstruments().stream().sorted().toList()))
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
        eventPublisher.publishEvent(new MemberLeftBand(bandId, userId));
    }

    @Transactional
    public BandResponse update(UUID bandId, UUID userId, UpdateBandRequest request) {
        BandMember membership = bandAccess.requireAdmin(bandId, userId);
        Band band = loadActiveBand(bandId);

        String name = null;
        if (request.name() != null) {
            name = request.name().trim();
            if (name.isEmpty() || name.length() > 80) {
                throw validation("name", "El nombre debe tener entre 1 y 80 caracteres.");
            }
        }
        String timezone = null;
        if (request.timezone() != null) {
            timezone = request.timezone().trim();
            UserService.validateTimezone(timezone);
        }
        if (request.minRehearsalMinutes() != null) {
            validateMinRehearsalMinutes(request.minRehearsalMinutes());
        }

        band.update(name, timezone, request.minRehearsalMinutes(), Instant.now());
        return BandResponse.of(band, membership.getRole());
    }

    /** Borrado lógico. Solo OWNER, y solo si no quedan otros miembros activos. */
    @Transactional
    public void delete(UUID bandId, UUID userId) {
        BandMember membership = bandAccess.requireActiveMember(bandId, userId);
        requireOwner(membership);
        long others = memberRepository.findByBandIdAndStatusOrderByJoinedAtAsc(bandId, MembershipStatus.ACTIVE)
                .stream()
                .filter(member -> !member.getUserId().equals(userId))
                .count();
        if (others > 0) {
            throw new ApiProblemException(
                    HttpStatus.CONFLICT,
                    "band-has-members",
                    "Band has other members",
                    "BAND_HAS_MEMBERS",
                    "The band can only be deleted when no other active members remain.");
        }
        loadActiveBand(bandId).softDelete(Instant.now());
    }

    @Transactional
    public void changeMemberRole(UUID bandId, UUID actorId, UUID targetId, BandRole newRole) {
        BandMember actor = bandAccess.requireActiveMember(bandId, actorId);
        requireOwner(actor);
        if (newRole == BandRole.OWNER) {
            throw validation("role", "Para cambiar la propiedad usa la transferencia de propiedad.");
        }
        BandMember target = findActiveMember(bandId, targetId);
        if (target.getRole() == BandRole.OWNER) {
            throw cannotChangeOwner();
        }
        target.changeRole(newRole, Instant.now());
    }

    /**
     * Transfiere la propiedad. El OWNER actual baja a ADMIN y se hace flush antes de promover
     * al nuevo, porque el índice único parcial solo admite un OWNER activo.
     */
    @Transactional
    public void transferOwnership(UUID bandId, UUID actorId, UUID targetId) {
        BandMember actor = bandAccess.requireActiveMember(bandId, actorId);
        requireOwner(actor);
        if (actorId.equals(targetId)) {
            throw validation("userId", "No puedes transferir la propiedad a ti mismo.");
        }
        BandMember target = findActiveMember(bandId, targetId);
        Instant now = Instant.now();
        actor.changeRole(BandRole.ADMIN, now);
        memberRepository.saveAndFlush(actor);
        target.changeRole(BandRole.OWNER, now);
        memberRepository.saveAndFlush(target);
    }

    /** Expulsa a un MEMBER. ADMIN u OWNER pueden expulsar; nadie expulsa a ADMIN ni OWNER. */
    @Transactional
    public void removeMember(UUID bandId, UUID actorId, UUID targetId) {
        bandAccess.requireAdmin(bandId, actorId);
        if (actorId.equals(targetId)) {
            throw validation("userId", "Para salir del grupo usa DELETE /bands/{id}/membership.");
        }
        BandMember target = findActiveMember(bandId, targetId);
        if (target.getRole() != BandRole.MEMBER) {
            throw new ApiProblemException(
                    HttpStatus.FORBIDDEN,
                    "forbidden-role",
                    "Forbidden",
                    "FORBIDDEN_ROLE",
                    "Solo se puede expulsar a miembros con rol MEMBER.");
        }
        target.remove(Instant.now());
        eventPublisher.publishEvent(new MemberLeftBand(bandId, targetId));
    }

    private BandMember findActiveMember(UUID bandId, UUID userId) {
        return memberRepository.findByBandIdAndUserId(bandId, userId)
                .filter(member -> member.getStatus() == MembershipStatus.ACTIVE)
                .orElseThrow(() -> new ApiProblemException(
                        HttpStatus.NOT_FOUND,
                        "member-not-found",
                        "Member not found",
                        "MEMBER_NOT_FOUND",
                        "Member not found in this band."));
    }

    private static void requireOwner(BandMember membership) {
        if (membership.getRole() != BandRole.OWNER) {
            throw new ApiProblemException(
                    HttpStatus.FORBIDDEN,
                    "forbidden-role",
                    "Forbidden",
                    "FORBIDDEN_ROLE",
                    "This action requires OWNER role.");
        }
    }

    private static ApiProblemException validation(String field, String detail) {
        return new ApiProblemException(
                HttpStatus.BAD_REQUEST,
                "validation-error",
                "Validation error",
                "VALIDATION_ERROR",
                detail,
                java.util.Map.of("field", field));
    }

    private static ApiProblemException cannotChangeOwner() {
        return new ApiProblemException(
                HttpStatus.CONFLICT,
                "cannot-change-owner-role",
                "Cannot change owner role",
                "CANNOT_CHANGE_OWNER_ROLE",
                "El rol del propietario solo cambia mediante transferencia de propiedad.");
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

    private String displayName(UUID userId) {
        var profile = userService.getProfiles(java.util.List.of(userId)).get(userId);
        return profile == null ? "Alguien" : profile.displayName();
    }
}
