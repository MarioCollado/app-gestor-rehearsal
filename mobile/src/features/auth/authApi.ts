import type { Instrument } from '@/lib/instruments';
import { API_BASE_URL, apiClient, getAccessToken } from '@/api/client';
import type { AuthTokens, UserProfile } from './types';

export async function login(email: string, password: string): Promise<AuthTokens> {
  const { data } = await apiClient.post<AuthTokens>('/auth/login', { email, password });
  return data;
}

export async function register(input: {
  displayName: string;
  email: string;
  password: string;
  timezone: string;
}): Promise<AuthTokens> {
  const { data } = await apiClient.post<AuthTokens>('/auth/register', input);
  return data;
}

export async function logout(refreshToken: string): Promise<void> {
  await apiClient.post('/auth/logout', { refreshToken });
}

export async function getMe(): Promise<UserProfile> {
  const { data } = await apiClient.get<UserProfile>('/users/me');
  return data;
}

export interface UpdateMeInput {
  displayName?: string;
  timezone?: string;
  acknowledgeTimezoneReinterpretation?: boolean;
  /** AAAA-MM-DD; "" borra el dato. */
  birthDate?: string;
  /** MALE | FEMALE | OTHER; "" borra el dato. */
  gender?: string;
}

export async function updateMe(input: UpdateMeInput): Promise<UserProfile> {
  const { data } = await apiClient.patch<UserProfile>('/users/me', input);
  return data;
}

/**
 * Sube la foto (JPEG o PNG). Se usa fetch y no axios: fetch en React Native añade el boundary
 * del multipart; axios con el Content-Type por defecto de apiClient lo rompe.
 */
export async function updateMyInstruments(instruments: Instrument[]): Promise<UserProfile> {
  const { data } = await apiClient.put<UserProfile>('/users/me/instruments', { instruments });
  return data;
}

export async function uploadAvatar(uri: string): Promise<UserProfile> {
  const form = new FormData();
  form.append('file', { uri, name: 'avatar.jpg', type: 'image/jpeg' } as unknown as Blob);
  const token = getAccessToken();
  const response = await fetch(`${API_BASE_URL}/users/me/avatar`, {
    method: 'PUT',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { detail?: string } | null;
    throw new Error(body?.detail ?? `No se pudo subir la foto (error ${response.status}).`);
  }
  return (await response.json()) as UserProfile;
}
