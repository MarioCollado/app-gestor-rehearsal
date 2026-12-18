package com.rehearsals.bands.event;

import java.util.UUID;

/** Publicado cuando un miembro sale del grupo o es expulsado. */
public record MemberLeftBand(UUID bandId, UUID userId) {
}
