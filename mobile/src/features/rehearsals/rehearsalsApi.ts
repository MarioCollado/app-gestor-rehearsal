import { apiClient } from '@/api/client';

export interface RehearsalSummary {
  id: string;
  status: 'PROPOSED' | 'CONFIRMED' | 'CANCELLED';
  startsAt: string;
  endsAt: string;
  location: string | null;
  expired: boolean;
  myResponse: 'PENDING' | 'ACCEPTED' | 'DECLINED' | null;
}

export interface Participant {
  userId: string;
  displayName: string;
  response: 'PENDING' | 'ACCEPTED' | 'DECLINED';
  removed: boolean;
  avatarUpdatedAt: string | null;
}

export interface Warning {
  code: string;
  message: string;
}

export interface RehearsalDetail {
  id: string;
  status: 'PROPOSED' | 'CONFIRMED' | 'CANCELLED';
  version: number;
  startsAt: string;
  endsAt: string;
  location: string | null;
  description: string | null;
  expired: boolean;
  participants: Participant[];
  warnings: Warning[];
  canModify: boolean;
}

export interface ProposeInput {
  startsAt: string;
  endsAt: string;
  location?: string;
  description?: string;
}

export async function listRehearsals(
  bandId: string,
  from: string,
  to: string,
): Promise<RehearsalSummary[]> {
  const { data } = await apiClient.get<RehearsalSummary[]>(`/bands/${bandId}/rehearsals`, {
    params: { from, to },
  });
  return data;
}

export async function getRehearsal(rehearsalId: string): Promise<RehearsalDetail> {
  const { data } = await apiClient.get<RehearsalDetail>(`/rehearsals/${rehearsalId}`);
  return data;
}

export async function proposeRehearsal(
  bandId: string,
  input: ProposeInput,
): Promise<RehearsalDetail> {
  const { data } = await apiClient.post<RehearsalDetail>(`/bands/${bandId}/rehearsals`, input);
  return data;
}

export async function respondRehearsal(
  rehearsalId: string,
  status: 'ACCEPTED' | 'DECLINED',
): Promise<RehearsalDetail> {
  const { data } = await apiClient.put<RehearsalDetail>(`/rehearsals/${rehearsalId}/responses/me`, {
    status,
  });
  return data;
}

export async function cancelRehearsal(rehearsalId: string): Promise<void> {
  await apiClient.post(`/rehearsals/${rehearsalId}/cancel`);
}

export interface ModifyInput {
  startsAt?: string;
  endsAt?: string;
  location?: string;
  description?: string;
}

/** Modifica un ensayo. `version` viaja en If-Match para detectar cambios concurrentes (412). */
export async function modifyRehearsal(
  rehearsalId: string,
  version: number,
  input: ModifyInput,
): Promise<RehearsalDetail> {
  const { data } = await apiClient.patch<RehearsalDetail>(`/rehearsals/${rehearsalId}`, input, {
    headers: { 'If-Match': String(version) },
  });
  return data;
}

export interface MyRehearsal {
  id: string;
  bandId: string;
  bandName: string;
  status: 'PROPOSED' | 'CONFIRMED';
  startsAt: string;
  endsAt: string;
  location: string | null;
  expired: boolean;
  myResponse: 'PENDING' | 'ACCEPTED' | 'DECLINED';
}

/** Ensayos de todos mis grupos. `zone` es la zona del dispositivo, la que usa la pantalla para mostrar horas. */
export async function listMyRehearsals(
  from: string,
  to: string,
  zone: string,
): Promise<MyRehearsal[]> {
  const { data } = await apiClient.get<MyRehearsal[]>('/me/rehearsals', {
    params: { from, to, zone },
  });
  return data;
}
