CREATE TABLE notifications (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users (id),
    type VARCHAR(40) NOT NULL,
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT chk_notifications_type CHECK (type IN (
        'REHEARSAL_CONFIRMED', 'REHEARSAL_CANCELLED', 'REHEARSAL_MODIFIED', 'PARTICIPANT_LEFT'))
);

CREATE INDEX idx_notifications_user_created ON notifications (user_id, created_at DESC);
