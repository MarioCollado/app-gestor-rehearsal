-- Prioridad que cada músico da a un grupo: 1 alta, 2 media, 3 baja.
ALTER TABLE band_members
    ADD COLUMN priority INTEGER NOT NULL DEFAULT 2,
    ADD CONSTRAINT chk_band_members_priority CHECK (priority BETWEEN 1 AND 3);
