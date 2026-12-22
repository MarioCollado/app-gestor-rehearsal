package com.rehearsals.auth.service;

import com.rehearsals.common.error.ApiProblemException;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

@Component
@Profile("!local")
public class SmtpPasswordResetMailer implements PasswordResetMailer {

    private final ObjectProvider<JavaMailSender> senders;
    private final String from;

    public SmtpPasswordResetMailer(
            ObjectProvider<JavaMailSender> senders,
            @Value("${app.mail.from:no-reply@rehearsals.local}") String from) {
        this.senders = senders;
        this.from = from;
    }

    @Override
    public void send(String to, String code) {
        JavaMailSender sender = senders.getIfAvailable();
        if (sender == null) {
            throw new ApiProblemException(
                    HttpStatus.SERVICE_UNAVAILABLE, "mail-not-configured", "Mail not configured",
                    "MAIL_NOT_CONFIGURED", "El envío de correo no está configurado.");
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(to);
        message.setSubject("Código para restablecer tu contraseña");
        message.setText("Tu código es " + code + ". Caduca en 15 minutos. "
                + "Si no lo has pedido, puedes ignorar este correo.");
        try {
            sender.send(message);
        } catch (MailException ex) {
            throw new ApiProblemException(
                    HttpStatus.SERVICE_UNAVAILABLE, "mail-failed", "Mail failed",
                    "MAIL_FAILED", "No se pudo enviar el correo. Inténtalo más tarde.");
        }
    }
}
