package com.rehearsals.availability.api;

import com.rehearsals.auth.security.AuthenticatedUser;
import com.rehearsals.availability.api.MatchDtos.PersonalDayDto;
import com.rehearsals.availability.service.AvailabilityService;
import com.rehearsals.availability.service.MatchService;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/availability")
public class AvailabilityController {

    private final AvailabilityService availabilityService;
    private final MatchService matchService;

    public AvailabilityController(AvailabilityService availabilityService, MatchService matchService) {
        this.availabilityService = availabilityService;
        this.matchService = matchService;
    }

    @GetMapping("/days")
    public List<PersonalDayDto> days(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return matchService.personalDays(user.userId(), from, to);
    }

    @GetMapping("/rules")
    public List<DayAvailabilityResponse> rules(@AuthenticationPrincipal AuthenticatedUser user) {
        return availabilityService.listRules(user.userId());
    }

    @PutMapping("/rules/{dayOfWeek}")
    public DayAvailabilityResponse putRule(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable int dayOfWeek,
            @Valid @RequestBody AvailabilityRequest request) {
        return availabilityService.putRule(user.userId(), dayOfWeek, request);
    }

    @GetMapping("/overrides")
    public List<DayAvailabilityResponse> overrides(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return availabilityService.listOverrides(user.userId(), from, to);
    }

    @PutMapping("/overrides/{date}")
    public DayAvailabilityResponse putOverride(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @Valid @RequestBody AvailabilityRequest request) {
        return availabilityService.putOverride(user.userId(), date, request);
    }

    @DeleteMapping("/overrides/{date}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteOverride(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        availabilityService.deleteOverride(user.userId(), date);
    }
}
