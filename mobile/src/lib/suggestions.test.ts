import { MAX_REHEARSAL_MINUTES, MIN_SUGGESTION_MINUTES, suggestionBlocks } from '@/lib/suggestions';

/** Fecha local a ISO (la función trabaja en hora local, así que el test también). */
const at = (hour: number, minute = 0, dayOffset = 0) =>
  new Date(2026, 11, 26 + dayOffset, hour, minute).toISOString();

const minutesOf = (block: { start: string; end: string }) =>
  (new Date(block.end).getTime() - new Date(block.start).getTime()) / 60_000;

describe('suggestionBlocks: casos normales', () => {
  it('un hueco de 2 h dentro del horario laborable da un único bloque', () => {
    const blocks = suggestionBlocks(at(10), at(12));
    expect(blocks).toHaveLength(1);
    expect(minutesOf(blocks[0])).toBe(120);
  });

  it('un hueco de exactamente 4 h da un único bloque', () => {
    const blocks = suggestionBlocks(at(10), at(14));
    expect(blocks).toHaveLength(1);
    expect(minutesOf(blocks[0])).toBe(MAX_REHEARSAL_MINUTES);
  });

  it('un hueco de 6 h se reparte en 4 h y 2 h', () => {
    const blocks = suggestionBlocks(at(10), at(16));
    expect(blocks.map(minutesOf)).toEqual([240, 120]);
    expect(blocks[1].start).toBe(blocks[0].end);
  });

  it('un hueco de 10 h da bloques contiguos de 4, 4 y 2 h', () => {
    const blocks = suggestionBlocks(at(9), at(19));
    expect(blocks.map(minutesOf)).toEqual([240, 240, 120]);
  });
});

describe('suggestionBlocks: casos límite', () => {
  it('un hueco fuera del horario laborable no genera sugerencias', () => {
    expect(suggestionBlocks(at(0), at(6))).toEqual([]);
  });

  it('recorta el inicio y el fin al horario laborable (09:00–22:00)', () => {
    const blocks = suggestionBlocks(at(6), at(23));
    expect(new Date(blocks[0].start).getHours()).toBe(9);
    expect(new Date(blocks[blocks.length - 1].end).getHours()).toBe(22);
    const total = blocks.reduce((sum, b) => sum + minutesOf(b), 0);
    expect(total).toBe(13 * 60);
  });

  it('un hueco que empieza antes de las 22:00 y acaba después solo cuenta hasta las 22:00', () => {
    const blocks = suggestionBlocks(at(21), at(23, 30));
    expect(blocks).toHaveLength(1);
    expect(minutesOf(blocks[0])).toBe(60);
  });

  it('un hueco de menos de 60 min no se sugiere', () => {
    expect(suggestionBlocks(at(10), at(10, 30))).toEqual([]);
  });

  it('un hueco de exactamente 60 min sí se sugiere', () => {
    const blocks = suggestionBlocks(at(10), at(11));
    expect(blocks).toHaveLength(1);
    expect(minutesOf(blocks[0])).toBe(MIN_SUGGESTION_MINUTES);
  });

  it('un hueco vacío (inicio igual al fin) no genera nada', () => {
    expect(suggestionBlocks(at(12), at(12))).toEqual([]);
  });

  it('un fin anterior al inicio no genera nada', () => {
    expect(suggestionBlocks(at(12), at(10))).toEqual([]);
  });

  it('ningún bloque supera la duración máxima y los bloques no se solapan', () => {
    const blocks = suggestionBlocks(at(9), at(22));
    blocks.forEach((b) => expect(minutesOf(b)).toBeLessThanOrEqual(MAX_REHEARSAL_MINUTES));
    for (let i = 1; i < blocks.length; i++) {
      expect(new Date(blocks[i].start).getTime()).toBeGreaterThanOrEqual(
        new Date(blocks[i - 1].end).getTime(),
      );
    }
  });
});
