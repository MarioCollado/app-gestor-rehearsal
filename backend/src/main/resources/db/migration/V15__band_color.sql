-- Color del grupo, compartido por todos sus miembros.
ALTER TABLE bands
    ADD COLUMN color_key VARCHAR(16) NOT NULL DEFAULT 'LILA',
    ADD CONSTRAINT chk_bands_color_key CHECK (color_key IN ('LILA', 'AZUL', 'ROSA', 'NARANJA', 'TURQUESA'));
