package com.rehearsals.rehearsals.api;

import com.rehearsals.auth.security.AuthenticatedUser;
import com.rehearsals.rehearsals.api.RehearsalDtos.CreateRehearsalRequest;
import com.rehearsals.rehearsals.api.RehearsalDtos.RehearsalDetail;
import com.rehearsals.rehearsals.api.RehearsalDtos.RehearsalSummary;
import com.rehearsals.rehearsals.api.RehearsalDtos.RespondRequest;
import com.rehearsals.rehearsals.api.RehearsalDtos.UpdateRehearsalRequest;
import com.rehearsals.common.error.ApiProblemException;
import com.rehearsals.rehearsals.service.RehearsalService;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class RehearsalController {

    private final RehearsalService rehearsalService;

    public RehearsalController(RehearsalService rehearsalService) {
        this.rehearsalService = rehearsalService;
    }

    @PostMapping("/api/v1/bands/{bandId}/rehearsals")
    @ResponseStatus(HttpStatus.CREATED)
    public RehearsalDetail propose(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID bandId,
            @Valid @RequestBody CreateRehearsalRequest request) {
        return rehearsalService.propose(bandId, user.userId(), request);
    }

    @GetMapping("/api/v1/bands/{bandId}/rehearsals")
    public List<RehearsalSummary> list(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID bandId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return rehearsalService.list(bandId, user.userId(), from, to);
    }

    @GetMapping("/api/v1/rehearsals/{id}")
    public RehearsalDetail get(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        return rehearsalService.get(id, user.userId());
    }

    @PutMapping("/api/v1/rehearsals/{id}/responses/me")
    public RehearsalDetail respond(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody RespondRequest request) {
        return rehearsalService.respond(id, user.userId(), request.status());
    }

    @PatchMapping("/api/v1/rehearsals/{id}")
    public RehearsalDetail modify(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @RequestHeader(value = "If-Match", required = false) String ifMatch,
            @Valid @RequestBody UpdateRehearsalRequest request) {
        if (ifMatch == null || ifMatch.isBlank()) {
            throw new ApiProblemException(HttpStatus.PRECONDITION_REQUIRED, "precondition-required",
                    "Precondition required", "PRECONDITION_REQUIRED",
                    "Debes enviar la cabecera If-Match con la versión del ensayo.");
        }
        long expectedVersion;
        try {
            expectedVersion = Long.parseLong(ifMatch.replace("\"", "").trim());
        } catch (NumberFormatException ex) {
            throw new ApiProblemException(HttpStatus.BAD_REQUEST, "invalid-if-match", "Invalid If-Match",
                    "INVALID_IF_MATCH", "If-Match debe contener la versión numérica del ensayo.");
        }
        return rehearsalService.modify(id, user.userId(), expectedVersion, request);
    }

    @PostMapping("/api/v1/rehearsals/{id}/cancel")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        rehearsalService.cancel(id, user.userId());
    }
}
