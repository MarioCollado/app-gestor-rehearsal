CREATE TABLE rehearsals (
    id UUID PRIMARY KEY,
    band_id UUID NOT NULL REFERENCES bands (id),
    created_by UUID NOT NULL REFERENCES users (id),
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ NOT NULL,
    location VARCHAR(120),
    description VARCHAR(2000),
    status VARCHAR(12) NOT NULL,
    confirmed_at TIMESTAMPTZ,
    cancelled_at TIMESTAMPTZ,
    cancelled_by UUID REFERENCES users (id),
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT chk_rehearsals_range CHECK (ends_at > starts_at),
    CONSTRAINT chk_rehearsals_status CHECK (status IN ('PROPOSED', 'CONFIRMED', 'CANCELLED')),
    CONSTRAINT chk_rehearsals_confirmed CHECK (confirmed_at IS NULL OR status = 'CONFIRMED'),
    CONSTRAINT chk_rehearsals_cancelled CHECK ((status = 'CANCELLED') = (cancelled_at IS NOT NULL))
);

CREATE INDEX idx_rehearsals_band_starts ON rehearsals (band_id, starts_at);

CREATE TABLE rehearsal_responses (
    id UUID PRIMARY KEY,
    rehearsal_id UUID NOT NULL REFERENCES rehearsals (id),
    user_id UUID NOT NULL REFERENCES users (id),
    status VARCHAR(10) NOT NULL,
    responded_at TIMESTAMPTZ,
    removed_at TIMESTAMPTZ,
    CONSTRAINT uq_rehearsal_responses_rehearsal_user UNIQUE (rehearsal_id, user_id),
    CONSTRAINT chk_rehearsal_responses_status CHECK (status IN ('PENDING', 'ACCEPTED', 'DECLINED'))
);

CREATE INDEX idx_rehearsal_responses_user ON rehearsal_responses (user_id);
