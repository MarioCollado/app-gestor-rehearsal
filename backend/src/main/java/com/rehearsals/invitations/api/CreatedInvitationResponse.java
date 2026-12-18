package com.rehearsals.invitations.api;

import java.time.Instant;

public record CreatedInvitationResponse(String code, Instant expiresAt) {
}
