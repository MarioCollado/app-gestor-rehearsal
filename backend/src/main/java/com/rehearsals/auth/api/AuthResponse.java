package com.rehearsals.auth.api;

import com.rehearsals.users.api.UserProfileResponse;

public record AuthResponse(
        String accessToken,
        String refreshToken,
        long expiresIn,
        UserProfileResponse user) {
}
