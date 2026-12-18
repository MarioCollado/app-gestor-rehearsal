CREATE TABLE bands (
    id UUID PRIMARY KEY,
    name VARCHAR(80) NOT NULL,
    timezone VARCHAR(64) NOT NULL,
    min_rehearsal_minutes SMALLINT NOT NULL DEFAULT 120,
    created_by UUID NOT NULL REFERENCES users (id),
    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT chk_bands_name_length CHECK (char_length(name) BETWEEN 1 AND 80),
    CONSTRAINT chk_bands_min_minutes CHECK (min_rehearsal_minutes BETWEEN 15 AND 720 AND min_rehearsal_minutes % 15 = 0)
);

CREATE TABLE band_members (
    id UUID PRIMARY KEY,
    band_id UUID NOT NULL REFERENCES bands (id),
    user_id UUID NOT NULL REFERENCES users (id),
    role VARCHAR(10) NOT NULL,
    status VARCHAR(10) NOT NULL,
    joined_at TIMESTAMPTZ NOT NULL,
    left_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT uq_band_members_band_user UNIQUE (band_id, user_id),
    CONSTRAINT chk_band_members_role CHECK (role IN ('OWNER', 'ADMIN', 'MEMBER')),
    CONSTRAINT chk_band_members_status CHECK (status IN ('ACTIVE', 'LEFT', 'REMOVED'))
);

CREATE UNIQUE INDEX uq_band_members_one_owner
    ON band_members (band_id)
    WHERE role = 'OWNER' AND status = 'ACTIVE';

CREATE INDEX idx_band_members_user_status ON band_members (user_id, status);

CREATE TABLE invitations (
    id UUID PRIMARY KEY,
    band_id UUID NOT NULL REFERENCES bands (id),
    created_by UUID NOT NULL REFERENCES users (id),
    code_hash VARCHAR(64) NOT NULL,
    status VARCHAR(10) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    accepted_by UUID REFERENCES users (id),
    accepted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT uq_invitations_code_hash UNIQUE (code_hash),
    CONSTRAINT chk_invitations_status CHECK (status IN ('PENDING', 'ACCEPTED', 'REVOKED')),
    CONSTRAINT chk_invitations_accepted CHECK ((status = 'ACCEPTED') = (accepted_by IS NOT NULL))
);

CREATE INDEX idx_invitations_band_status ON invitations (band_id, status);
