package com.rehearsals.invitations.api;

import com.rehearsals.auth.security.AuthenticatedUser;
import com.rehearsals.bands.api.BandResponse;
import com.rehearsals.bands.service.BandService;
import com.rehearsals.invitations.service.InvitationService;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/invitations")
public class InvitationController {

    private final InvitationService invitationService;
    private final BandService bandService;

    public InvitationController(InvitationService invitationService, BandService bandService) {
        this.invitationService = invitationService;
        this.bandService = bandService;
    }

    @PostMapping("/accept")
    public BandResponse accept(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody AcceptInvitationRequest request) {
        UUID bandId = invitationService.accept(request.code(), user.userId());
        return bandService.get(bandId, user.userId());
    }
}
