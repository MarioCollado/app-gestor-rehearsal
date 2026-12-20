import axios, { AxiosError, create, isAxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { AuthTokens } from '@/features/auth/types';
import { clearRefreshToken, loadRefreshToken, saveRefreshToken } from '@/lib/tokenStorage';

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080/api/v1';

const AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

let accessToken: string | null = null;

/** Token actual, para cabeceras de recursos que el móvil carga directamente (p. ej. fotos). */
export function getAccessToken(): string | null {
  return accessToken;
}
let sessionExpiredHandler: (() => void) | null = null;
let refreshInFlight: Promise<AuthTokens | null> | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function setSessionExpiredHandler(handler: (() => void) | null): void {
  sessionExpiredHandler = handler;
}

export const apiClient = create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  if (accessToken && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

/**
 * Usa el refresh token guardado para obtener una sesión nueva.
 * Devuelve null si no hay sesión. Solo borra la sesión local ante un 401 del servidor,
 * para no cerrar sesión por un fallo de red.
 */
export function restoreSession(): Promise<AuthTokens | null> {
  if (!refreshInFlight) {
    refreshInFlight = performRefresh().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

async function performRefresh(): Promise<AuthTokens | null> {
  const refreshToken = await loadRefreshToken();
  if (!refreshToken) {
    return null;
  }
  try {
    const { data } = await axios.post<AuthTokens>(
      `${API_BASE_URL}/auth/refresh`,
      { refreshToken },
      { timeout: 10000 },
    );
    await saveRefreshToken(data.refreshToken);
    accessToken = data.accessToken;
    return data;
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 401) {
      await clearRefreshToken();
      accessToken = null;
      sessionExpiredHandler?.();
    }
    return null;
  }
}

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined;
    const isAuthCall = AUTH_PATHS.some((path) => config?.url?.startsWith(path));
    if (error.response?.status !== 401 || !config || config._retry || isAuthCall) {
      throw error;
    }
    config._retry = true;
    const tokens = await restoreSession();
    if (!tokens) {
      throw error;
    }
    config.headers.Authorization = `Bearer ${tokens.accessToken}`;
    return apiClient(config);
  },
);
