CREATE TABLE user_instruments (
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    instrument VARCHAR(30) NOT NULL,
    PRIMARY KEY (user_id, instrument),
    CONSTRAINT chk_user_instruments_value CHECK (instrument IN ('VOICE', 'GUITAR_ELECTRIC', 'GUITAR_ACOUSTIC', 'BASS', 'DRUMS', 'KEYBOARD', 'PIANO', 'SYNTH', 'VIOLIN', 'CELLO', 'SAXOPHONE', 'TRUMPET', 'FLUTE', 'PERCUSSION', 'OTHER'))
);

CREATE TABLE band_member_instruments (
    member_id UUID NOT NULL REFERENCES band_members (id) ON DELETE CASCADE,
    instrument VARCHAR(30) NOT NULL,
    PRIMARY KEY (member_id, instrument),
    CONSTRAINT chk_band_member_instruments_value CHECK (instrument IN ('VOICE', 'GUITAR_ELECTRIC', 'GUITAR_ACOUSTIC', 'BASS', 'DRUMS', 'KEYBOARD', 'PIANO', 'SYNTH', 'VIOLIN', 'CELLO', 'SAXOPHONE', 'TRUMPET', 'FLUTE', 'PERCUSSION', 'OTHER'))
);
