package com.rehearsals.users.api;

import com.rehearsals.auth.security.AuthenticatedUser;
import com.rehearsals.instruments.api.InstrumentsRequest;
import com.rehearsals.instruments.service.InstrumentService;
import com.rehearsals.users.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users/me")
@Tag(name = "Users", description = "Authenticated user profile endpoints")
public class UserController {

    private final UserService userService;
    private final InstrumentService instrumentService;

    public UserController(UserService userService, InstrumentService instrumentService) {
        this.userService = userService;
        this.instrumentService = instrumentService;
    }

    @GetMapping
    @Operation(summary = "Get current authenticated user profile")
    public UserProfileResponse getMe(@AuthenticationPrincipal AuthenticatedUser user) {
        return userService.getMe(user.userId());
    }

    @PutMapping("/instruments")
    @Operation(summary = "Replace my instruments")
    public UserProfileResponse updateInstruments(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody InstrumentsRequest request) {
        return instrumentService.updateMine(user.userId(), request.instruments());
    }

    @PatchMapping
    @Operation(summary = "Update current user display name or timezone")
    public UserProfileResponse updateMe(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody UpdateMeRequest request) {
        return userService.updateMe(user.userId(), request);
    }
}
