package com.rehearsals.bands.api;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

public record InviteFriendsRequest(@NotNull @Size(min = 1, max = 50) List<UUID> userIds) {
}
