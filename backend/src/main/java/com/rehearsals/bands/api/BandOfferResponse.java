package com.rehearsals.bands.api;

import java.time.Instant;
import java.util.UUID;

public record BandOfferResponse(UUID bandId, String bandName, Instant invitedAt) {
}
