package com.rehearsals.users.api;

import java.util.UUID;

public record UserProfileResponse(UUID id, String email, String displayName, String timezone) {
}
