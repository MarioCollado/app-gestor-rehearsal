import { apiClient } from '@/api/client';
import type { Band, BandMember, CreatedInvitation } from '@/features/bands/types';

export async function listBands(): Promise<Band[]> {
  const { data } = await apiClient.get<Band[]>('/bands');
  return data;
}

export async function getBand(bandId: string): Promise<Band> {
  const { data } = await apiClient.get<Band>(`/bands/${bandId}`);
  return data;
}

export async function listMembers(bandId: string): Promise<BandMember[]> {
  const { data } = await apiClient.get<BandMember[]>(`/bands/${bandId}/members`);
  return data;
}

export async function createBand(input: { name: string; timezone: string }): Promise<Band> {
  const { data } = await apiClient.post<Band>('/bands', input);
  return data;
}

export async function createInvitation(bandId: string): Promise<CreatedInvitation> {
  const { data } = await apiClient.post<CreatedInvitation>(`/bands/${bandId}/invitations`);
  return data;
}

export async function acceptInvitation(code: string): Promise<Band> {
  const { data } = await apiClient.post<Band>('/invitations/accept', { code });
  return data;
}

export async function leaveBand(bandId: string): Promise<void> {
  await apiClient.post(`/bands/${bandId}/leave`);
}
