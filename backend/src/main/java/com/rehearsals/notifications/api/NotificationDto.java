package com.rehearsals.notifications.api;

import com.rehearsals.notifications.domain.Notification;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

public record NotificationDto(
        UUID id,
        String type,
        Map<String, Object> payload,
        Instant createdAt,
        Instant readAt) {

    public static NotificationDto of(Notification notification) {
        return new NotificationDto(
                notification.getId(),
                notification.getType().name(),
                notification.getPayload(),
                notification.getCreatedAt(),
                notification.getReadAt());
    }
}
