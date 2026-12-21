import { apiClient } from '@/api/client';
import type { Instrument } from '@/lib/instruments';

export interface Friend {
  userId: string;
  displayName: string;
  avatarUpdatedAt: string | null;
  instruments: Instrument[];
}

export interface FriendRequests {
  incoming: Friend[];
  outgoing: Friend[];
}

export async function listFriends(): Promise<Friend[]> {
  const { data } = await apiClient.get<Friend[]>('/friends');
  return data;
}

export async function listFriendRequests(): Promise<FriendRequests> {
  const { data } = await apiClient.get<FriendRequests>('/friends/requests');
  return data;
}

/** Envía una solicitud. Queda pendiente hasta que la otra persona la acepte. */
export async function sendFriendRequest(userId: string): Promise<void> {
  await apiClient.put(`/friends/${userId}`);
}

export async function acceptFriendRequest(userId: string): Promise<void> {
  await apiClient.post(`/friends/${userId}/accept`);
}

/** Cancela una solicitud enviada, rechaza una recibida o quita una amistad. */
export async function removeFriend(userId: string): Promise<void> {
  await apiClient.delete(`/friends/${userId}`);
}
