package com.rehearsals.bands.api;

import com.rehearsals.auth.security.AuthenticatedUser;
import com.rehearsals.bands.service.BandService;
import com.rehearsals.instruments.api.InstrumentsRequest;
import com.rehearsals.instruments.service.InstrumentService;
import com.rehearsals.invitations.api.CreatedInvitationResponse;
import com.rehearsals.invitations.service.InvitationService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/bands")
public class BandController {

    private final BandService bandService;
    private final InvitationService invitationService;
    private final InstrumentService instrumentService;

    public BandController(
            BandService bandService,
            InvitationService invitationService,
            InstrumentService instrumentService) {
        this.instrumentService = instrumentService;
        this.bandService = bandService;
        this.invitationService = invitationService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BandResponse create(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody CreateBandRequest request) {
        return bandService.create(user.userId(), request);
    }

    @GetMapping
    public List<BandResponse> list(@AuthenticationPrincipal AuthenticatedUser user) {
        return bandService.listMine(user.userId());
    }

    @GetMapping("/{bandId}")
    public BandResponse get(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID bandId) {
        return bandService.get(bandId, user.userId());
    }

    @GetMapping("/{bandId}/members")
    public List<MemberResponse> members(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID bandId) {
        return bandService.listMembers(bandId, user.userId());
    }

    @PatchMapping("/{bandId}")
    public BandResponse update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID bandId,
            @Valid @RequestBody UpdateBandRequest request) {
        return bandService.update(bandId, user.userId(), request);
    }

    @DeleteMapping("/{bandId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID bandId) {
        bandService.delete(bandId, user.userId());
    }

    @PutMapping("/{bandId}/color")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void updateColor(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID bandId,
            @Valid @RequestBody ColorRequest request) {
        bandService.changeColor(bandId, user.userId(), request.colorKey());
    }

    @PutMapping("/{bandId}/members/me/priority")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void updateMyPriority(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID bandId,
            @Valid @RequestBody PriorityRequest request) {
        bandService.changeMyPriority(bandId, user.userId(), request.priority());
    }

    @PutMapping("/{bandId}/members/me/instruments")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void updateMyInstruments(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID bandId,
            @Valid @RequestBody InstrumentsRequest request) {
        instrumentService.replaceForBand(bandId, user.userId(), request.instruments());
    }

    @PatchMapping("/{bandId}/members/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changeRole(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID bandId,
            @PathVariable UUID userId,
            @Valid @RequestBody ChangeRoleRequest request) {
        bandService.changeMemberRole(bandId, user.userId(), userId, request.role());
    }

    @DeleteMapping("/{bandId}/members/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeMember(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID bandId,
            @PathVariable UUID userId) {
        bandService.removeMember(bandId, user.userId(), userId);
    }

    @PostMapping("/{bandId}/ownership-transfer")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void transferOwnership(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID bandId,
            @Valid @RequestBody TransferOwnershipRequest request) {
        bandService.transferOwnership(bandId, user.userId(), request.userId());
    }

    @DeleteMapping("/{bandId}/membership")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void leave(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID bandId) {
        bandService.leave(bandId, user.userId());
    }

    @PostMapping("/{bandId}/invitations")
    @ResponseStatus(HttpStatus.CREATED)
    public CreatedInvitationResponse createInvitation(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID bandId) {
        return invitationService.create(bandId, user.userId());
    }

    @PostMapping("/{bandId}/friend-invites")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void inviteFriends(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID bandId,
            @Valid @RequestBody InviteFriendsRequest request) {
        bandService.inviteFriends(bandId, user.userId(), request.userIds());
    }
}
