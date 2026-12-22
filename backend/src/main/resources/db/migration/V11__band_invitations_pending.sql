-- Amigos añadidos al crear un grupo quedan INVITED hasta que aceptan.
ALTER TABLE band_members DROP CONSTRAINT chk_band_members_status;
ALTER TABLE band_members ADD CONSTRAINT chk_band_members_status
    CHECK (status IN ('ACTIVE', 'LEFT', 'REMOVED', 'INVITED'));
