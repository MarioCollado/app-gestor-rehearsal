-- Solicitudes de amistad: una fila por par (quien pide → a quien), con estado PENDING o ACCEPTED.
-- La V9 aún no tenía datos de producción; se vacía para pasar al modelo con aceptación.
DELETE FROM friendships;

ALTER TABLE friendships RENAME COLUMN user_id TO requester_id;
ALTER TABLE friendships RENAME COLUMN friend_id TO addressee_id;

ALTER TABLE friendships
    ADD COLUMN status VARCHAR(10) NOT NULL DEFAULT 'PENDING',
    ADD COLUMN responded_at TIMESTAMPTZ,
    ADD CONSTRAINT chk_friendships_status CHECK (status IN ('PENDING', 'ACCEPTED'));

DROP INDEX IF EXISTS idx_friendships_friend;
CREATE INDEX idx_friendships_addressee ON friendships (addressee_id);
