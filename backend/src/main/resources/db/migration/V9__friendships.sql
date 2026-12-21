-- Amistad simétrica: se guarda una fila por cada sentido (A→B y B→A) para consultas simples.
CREATE TABLE friendships (
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    friend_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (user_id, friend_id),
    CONSTRAINT chk_friendships_not_self CHECK (user_id <> friend_id)
);

CREATE INDEX idx_friendships_friend ON friendships (friend_id);
