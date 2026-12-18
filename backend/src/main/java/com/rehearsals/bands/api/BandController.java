package com.rehearsals.bands.api;

import com.rehearsals.auth.security.AuthenticatedUser;
import com.rehearsals.bands.service.BandService;
import com.rehearsals.invitations.api.CreatedInvitationResponse;
import com.rehearsals.invitations.service.InvitationService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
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

    public BandController(BandService bandService, InvitationService invitationService) {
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

    @PostMapping("/{bandId}/leave")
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
}
