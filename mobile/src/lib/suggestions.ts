/** Duración máxima de un ensayo propuesto. */
export const MAX_REHEARSAL_MINUTES = 240;
/** Horario laborable en el que se sugieren ensayos (hora local). */
export const WORKDAY_START_MINUTES = 9 * 60;
export const WORKDAY_END_MINUTES = 22 * 60;
export const MIN_SUGGESTION_MINUTES = 60;

/** Trocea un hueco libre en bloques de hasta 4 h dentro del horario laborable. */
export function suggestionBlocks(
  startIso: string,
  endIso: string,
): { start: string; end: string }[] {
  const start = new Date(startIso);
  const dayStart = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const workStart = dayStart.getTime() + WORKDAY_START_MINUTES * 60_000;
  const workEnd = dayStart.getTime() + WORKDAY_END_MINUTES * 60_000;
  let cursor = Math.max(new Date(startIso).getTime(), workStart);
  const limit = Math.min(new Date(endIso).getTime(), workEnd);
  const blocks: { start: string; end: string }[] = [];
  while (limit - cursor >= MIN_SUGGESTION_MINUTES * 60_000) {
    const blockEnd = Math.min(cursor + MAX_REHEARSAL_MINUTES * 60_000, limit);
    blocks.push({
      start: new Date(cursor).toISOString(),
      end: new Date(blockEnd).toISOString(),
    });
    cursor = blockEnd;
  }
  return blocks;
}
