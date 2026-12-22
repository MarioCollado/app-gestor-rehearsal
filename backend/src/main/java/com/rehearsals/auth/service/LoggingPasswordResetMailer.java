package com.rehearsals.auth.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/** Solo en perfil local: escribe el código en el log en lugar de enviar correo. */
@Component
@Profile("local")
public class LoggingPasswordResetMailer implements PasswordResetMailer {

    private static final Logger log = LoggerFactory.getLogger(LoggingPasswordResetMailer.class);

    @Override
    public void send(String to, String code) {
        log.info("Código de recuperación (solo local) para {}: {}", to, code);
    }
}
