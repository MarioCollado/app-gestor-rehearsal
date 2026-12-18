CREATE TABLE availability_rules (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users (id),
    day_of_week SMALLINT NOT NULL,
    mode VARCHAR(20) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT uq_availability_rules_user_day UNIQUE (user_id, day_of_week),
    CONSTRAINT chk_availability_rules_day CHECK (day_of_week BETWEEN 1 AND 7),
    CONSTRAINT chk_availability_rules_mode CHECK (mode IN ('ALL_DAY', 'INTERVALS', 'UNAVAILABLE'))
);

CREATE TABLE availability_overrides (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users (id),
    date DATE NOT NULL,
    mode VARCHAR(20) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT uq_availability_overrides_user_date UNIQUE (user_id, date),
    CONSTRAINT chk_availability_overrides_mode CHECK (mode IN ('ALL_DAY', 'INTERVALS', 'UNAVAILABLE'))
);

CREATE TABLE availability_intervals (
    id UUID PRIMARY KEY,
    rule_id UUID REFERENCES availability_rules (id) ON DELETE CASCADE,
    override_id UUID REFERENCES availability_overrides (id) ON DELETE CASCADE,
    start_minute SMALLINT NOT NULL,
    end_minute SMALLINT NOT NULL,
    CONSTRAINT chk_availability_intervals_parent CHECK ((rule_id IS NULL) <> (override_id IS NULL)),
    CONSTRAINT chk_availability_intervals_range CHECK (
        start_minute >= 0 AND end_minute <= 1440 AND start_minute < end_minute
        AND start_minute % 15 = 0 AND end_minute % 15 = 0)
);

CREATE INDEX idx_availability_intervals_rule ON availability_intervals (rule_id);
CREATE INDEX idx_availability_intervals_override ON availability_intervals (override_id);
