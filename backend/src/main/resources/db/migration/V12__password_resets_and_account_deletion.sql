-- Códigos de recuperación de contraseña: solo se guarda el hash, con caducidad y límite de intentos.
CREATE TABLE password_resets (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    code_hash VARCHAR(64) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT chk_password_resets_attempts CHECK (attempts >= 0)
);

CREATE INDEX idx_password_resets_user ON password_resets (user_id);
