package com.rehearsals.availability.api;

import com.rehearsals.auth.security.AuthenticatedUser;
import com.rehearsals.availability.api.MatchDtos.MatchDayResponse;
import com.rehearsals.availability.service.MatchService;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/bands/{bandId}/availability")
public class MatchController {

    private final MatchService matchService;

    public MatchController(MatchService matchService) {
        this.matchService = matchService;
    }

    @GetMapping("/matches")
    public List<MatchDayResponse> matches(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID bandId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return matchService.matches(bandId, user.userId(), from, to);
    }
}
