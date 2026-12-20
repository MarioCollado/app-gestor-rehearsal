package com.rehearsals.users.api;

import jakarta.validation.constraints.Size;

public record UpdateMeRequest(
        @Size(min = 1, max = 60) String displayName,
        @Size(min = 1, max = 64) String timezone,
        Boolean acknowledgeTimezoneReinterpretation,
        /** AAAA-MM-DD. Enviar "" lo borra. Omitido = no se cambia. */
        String birthDate,
        /** MALE, FEMALE, OTHER. Enviar "" lo borra. Omitido = no se cambia. */
        String gender) {
}
