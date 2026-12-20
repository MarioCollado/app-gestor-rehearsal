ALTER TABLE users
    ADD COLUMN birth_date DATE,
    ADD COLUMN gender VARCHAR(10),
    ADD COLUMN avatar_updated_at TIMESTAMPTZ,
    ADD CONSTRAINT chk_users_gender CHECK (gender IS NULL OR gender IN ('MALE', 'FEMALE', 'OTHER'));

CREATE TABLE user_avatars (
    user_id UUID PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    content_type VARCHAR(30) NOT NULL,
    data BYTEA NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT chk_user_avatars_type CHECK (content_type IN ('image/jpeg', 'image/png'))
);
