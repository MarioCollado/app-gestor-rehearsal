package com.rehearsals.invitations.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AcceptInvitationRequest(@NotBlank @Size(min = 16, max = 16) String code) {
}
