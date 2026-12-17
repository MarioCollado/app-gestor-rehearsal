import { isAxiosError } from 'axios';

/** Extrae el mensaje `detail` de un ProblemDetail del backend, o un texto genérico. */
export function getApiErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const detail = (error.response?.data as { detail?: unknown } | undefined)?.detail;
    if (typeof detail === 'string' && detail.length > 0) {
      return detail;
    }
    if (!error.response) {
      return 'No se pudo conectar con el servidor.';
    }
  }
  return 'No se pudo completar la operación. Inténtalo de nuevo.';
}
