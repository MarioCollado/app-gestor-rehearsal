/** Fecha local como YYYY-MM-DD (sin pasar por UTC). */
export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Hora local del dispositivo de un instante ISO, en HH:MM. */
export function formatTime(iso: string): string {
  const date = new Date(iso);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** Minutos desde medianoche a HH:MM. Devuelve null si no es una hora válida en múltiplos de 15. */
export function hhmmToMinutes(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) {
    return null;
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 24 || minutes > 59) {
    return null;
  }
  const total = hours * 60 + minutes;
  if (total > 1440 || total % 15 !== 0) {
    return null;
  }
  return total;
}

export function minutesToHhmm(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

const WEEKDAYS_ES = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

/** Fecha local como DD/MM/YYYY. */
export function formatDateDMY(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${date.getFullYear()}`;
}

/** Fecha YYYY-MM-DD (de la API) como DD/MM/YYYY. */
export function formatIsoDateDMY(iso: string): string {
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year}`;
}

/** Día de la semana y fecha local de un instante ISO: "lun 22/12/2026". */
export function formatWeekdayDate(iso: string): string {
  const date = new Date(iso);
  return `${WEEKDAYS_ES[date.getDay()]} ${formatDateDMY(date)}`;
}
