import type { Instrument } from '@/lib/instruments';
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

export async function updateMyBandInstruments(
  bandId: string,
  instruments: Instrument[],
): Promise<void> {
  await apiClient.put(`/bands/${bandId}/members/me/instruments`, { instruments });
}

export async function createBand(input: {
  name: string;
  timezone: string;
  friendIds?: string[];
  colorKey?: string;
}): Promise<Band> {
  const { data } = await apiClient.post<Band>('/bands', input);
  return data;
}

export async function createInvitation(bandId: string): Promise<CreatedInvitation> {
  const { data } = await apiClient.post<CreatedInvitation>(`/bands/${bandId}/invitations`);
  return data;
}

export async function acceptInvitation(code: string): Promise<Band> {
  const { data } = await apiClient.post<Band>('/invitations/redeem', { code });
  return data;
}

export async function changeMemberRole(
  bandId: string,
  userId: string,
  role: 'ADMIN' | 'MEMBER',
): Promise<void> {
  await apiClient.patch(`/bands/${bandId}/members/${userId}`, { role });
}

export async function removeMember(bandId: string, userId: string): Promise<void> {
  await apiClient.delete(`/bands/${bandId}/members/${userId}`);
}

export async function transferOwnership(bandId: string, userId: string): Promise<void> {
  await apiClient.post(`/bands/${bandId}/ownership-transfer`, { userId });
}

export async function leaveBand(bandId: string): Promise<void> {
  await apiClient.delete(`/bands/${bandId}/membership`);
}

export interface BandOffer {
  bandId: string;
  bandName: string;
  invitedAt: string;
}

export async function listBandOffers(): Promise<BandOffer[]> {
  const { data } = await apiClient.get<BandOffer[]>('/band-offers');
  return data;
}

export async function acceptBandOffer(bandId: string): Promise<void> {
  await apiClient.post(`/band-offers/${bandId}/accept`);
}

export async function declineBandOffer(bandId: string): Promise<void> {
  await apiClient.post(`/band-offers/${bandId}/decline`);
}

/** Invita a amigos aceptados a un grupo ya creado. Solo OWNER y ADMIN. */
export async function inviteFriendsToBand(bandId: string, userIds: string[]): Promise<void> {
  await apiClient.post(`/bands/${bandId}/friend-invites`, { userIds });
}

export async function setMyPriority(bandId: string, priority: 1 | 2 | 3): Promise<void> {
  await apiClient.put(`/bands/${bandId}/members/me/priority`, { priority });
}

export async function setBandColor(bandId: string, colorKey: string): Promise<void> {
  await apiClient.put(`/bands/${bandId}/color`, { colorKey });
}
