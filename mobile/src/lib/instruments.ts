/** Catálogo cerrado de instrumentos. Los códigos coinciden con el enum del backend (Instrument.java). */
export const INSTRUMENTS = [
  { code: 'VOICE', label: 'Voz' },
  { code: 'GUITAR_ELECTRIC', label: 'Guitarra eléctrica' },
  { code: 'GUITAR_ACOUSTIC', label: 'Guitarra acústica' },
  { code: 'BASS', label: 'Bajo' },
  { code: 'DRUMS', label: 'Batería' },
  { code: 'KEYBOARD', label: 'Teclado' },
  { code: 'PIANO', label: 'Piano' },
  { code: 'SYNTH', label: 'Sintetizador' },
  { code: 'VIOLIN', label: 'Violín' },
  { code: 'CELLO', label: 'Violonchelo' },
  { code: 'SAXOPHONE', label: 'Saxofón' },
  { code: 'TRUMPET', label: 'Trompeta' },
  { code: 'FLUTE', label: 'Flauta' },
  { code: 'PERCUSSION', label: 'Percusión' },
  { code: 'OTHER', label: 'Otro' },
] as const;

export type Instrument = (typeof INSTRUMENTS)[number]['code'];

const LABELS: Record<string, string> = Object.fromEntries(
  INSTRUMENTS.map((i) => [i.code, i.label]),
);

export function instrumentLabel(code: Instrument): string {
  return LABELS[code] ?? code;
}
