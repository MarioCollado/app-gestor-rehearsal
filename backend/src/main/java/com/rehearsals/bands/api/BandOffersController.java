package com.rehearsals.bands.api;

import com.rehearsals.auth.security.AuthenticatedUser;
import com.rehearsals.bands.service.BandService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/band-offers")
@Tag(name = "Band offers", description = "Invitaciones pendientes a grupos")
public class BandOffersController {

    private final BandService bandService;

    public BandOffersController(BandService bandService) {
        this.bandService = bandService;
    }

    @GetMapping
    @Operation(summary = "Mis invitaciones pendientes a grupos")
    public List<BandOfferResponse> offers(@AuthenticationPrincipal AuthenticatedUser user) {
        return bandService.offers(user.userId());
    }

    @PostMapping("/{bandId}/accept")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Aceptar invitación a un grupo")
    public void accept(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID bandId) {
        bandService.acceptOffer(bandId, user.userId());
    }

    @PostMapping("/{bandId}/decline")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Rechazar invitación a un grupo")
    public void decline(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID bandId) {
        bandService.declineOffer(bandId, user.userId());
    }
}
