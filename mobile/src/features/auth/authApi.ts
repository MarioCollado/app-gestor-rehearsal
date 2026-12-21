import { apiClient } from '@/api/client';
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

/** Sube la foto (JPEG o PNG) como multipart. El servidor valida el formato real y el tamaño (2 MB). */
export async function uploadAvatar(uri: string): Promise<UserProfile> {
  const form = new FormData();
  form.append('file', { uri, name: 'avatar.jpg', type: 'image/jpeg' } as unknown as Blob);
  const { data } = await apiClient.put<UserProfile>('/users/me/avatar', form, {
    // Content-Type undefined: RN añade multipart con su boundary; el default JSON de apiClient lo rompería.
    headers: { 'Content-Type': undefined },
    transformRequest: [(body) => body],
  });
  return data;
}
