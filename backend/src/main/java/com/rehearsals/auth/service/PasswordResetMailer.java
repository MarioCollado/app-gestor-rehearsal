package com.rehearsals.auth.service;

/** Envío del código de recuperación. Implementación SMTP fuera de local; en local se escribe en el log. */
public interface PasswordResetMailer {

    void send(String to, String code);
}
