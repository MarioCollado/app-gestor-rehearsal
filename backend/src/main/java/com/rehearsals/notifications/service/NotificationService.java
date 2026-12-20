package com.rehearsals.notifications.service;

import com.rehearsals.common.error.ApiProblemException;
import com.rehearsals.notifications.domain.Notification;
import com.rehearsals.notifications.domain.NotificationType;
import com.rehearsals.notifications.repository.NotificationRepository;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    /** Se llama dentro de la transacción del cambio que la origina: aviso y cambio son atómicos. */
    @Transactional
    public void notify(Collection<UUID> userIds, NotificationType type, Map<String, Object> payload) {
        Instant now = Instant.now();
        for (UUID userId : userIds) {
            notificationRepository.save(new Notification(UUID.randomUUID(), userId, type, payload, now));
        }
    }

    @Transactional(readOnly = true)
    public List<Notification> latest(UUID userId) {
        return notificationRepository.findTop50ByUserIdOrderByCreatedAtDesc(userId);
    }

    @Transactional
    public void markRead(UUID notificationId, UUID userId) {
        Notification notification = notificationRepository.findByIdAndUserId(notificationId, userId)
                .orElseThrow(() -> new ApiProblemException(HttpStatus.NOT_FOUND, "notification-not-found",
                        "Notification not found", "NOTIFICATION_NOT_FOUND", "Notificación no encontrada."));
        notification.markRead(Instant.now());
    }
}
