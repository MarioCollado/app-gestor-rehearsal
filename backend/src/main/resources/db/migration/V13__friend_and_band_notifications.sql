-- Nuevos avisos: solicitudes de amistad, aceptaciones e invitaciones a grupos.
ALTER TABLE notifications DROP CONSTRAINT chk_notifications_type;
ALTER TABLE notifications ADD CONSTRAINT chk_notifications_type CHECK (type IN (
    'REHEARSAL_CONFIRMED', 'REHEARSAL_CANCELLED', 'REHEARSAL_MODIFIED', 'PARTICIPANT_LEFT',
    'FRIEND_REQUEST', 'FRIEND_ACCEPTED', 'BAND_INVITATION'));
