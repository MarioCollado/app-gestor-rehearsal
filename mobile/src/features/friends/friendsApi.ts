import { apiClient } from '@/api/client';
import type { Instrument } from '@/lib/instruments';

export interface Friend {
  userId: string;
  displayName: string;
  avatarUpdatedAt: string | null;
  instruments: Instrument[];
}

export async function listFriends(): Promise<Friend[]> {
  const { data } = await apiClient.get<Friend[]>('/friends');
  return data;
}

/** Añade un amigo. Solo funciona con miembros de un grupo que compartas. */
export async function addFriend(userId: string): Promise<void> {
  await apiClient.put(`/friends/${userId}`);
}

export async function removeFriend(userId: string): Promise<void> {
  await apiClient.delete(`/friends/${userId}`);
}
