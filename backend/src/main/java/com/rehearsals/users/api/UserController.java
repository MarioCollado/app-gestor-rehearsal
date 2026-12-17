package com.rehearsals.users.api;

import com.rehearsals.auth.security.AuthenticatedUser;
import com.rehearsals.users.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users/me")
@Tag(name = "Users", description = "Authenticated user profile endpoints")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    @Operation(summary = "Get current authenticated user profile")
    public UserProfileResponse getMe(@AuthenticationPrincipal AuthenticatedUser user) {
        return userService.getMe(user.userId());
    }

    @PatchMapping
    @Operation(summary = "Update current user display name or timezone")
    public UserProfileResponse updateMe(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody UpdateMeRequest request) {
        return userService.updateMe(user.userId(), request);
    }
}
