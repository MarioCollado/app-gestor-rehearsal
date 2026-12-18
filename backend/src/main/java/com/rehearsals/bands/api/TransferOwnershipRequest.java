package com.rehearsals.bands.api;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record TransferOwnershipRequest(@NotNull UUID userId) {
}
