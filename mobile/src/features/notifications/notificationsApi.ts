import { apiClient } from '@/api/client';

export type NotificationType =
  | 'REHEARSAL_CONFIRMED'
  | 'REHEARSAL_CANCELLED'
  | 'REHEARSAL_MODIFIED'
  | 'PARTICIPANT_LEFT'
  | 'FRIEND_REQUEST'
  | 'FRIEND_ACCEPTED'
  | 'BAND_INVITATION';

export interface AppNotification {
  id: string;
  type: NotificationType;
  payload: {
    bandId?: string;
    rehearsalId?: string;
    startsAt?: string;
    bandName?: string;
    name?: string;
    userId?: string;
  };
  createdAt: string;
  readAt: string | null;
}

export async function listNotifications(): Promise<AppNotification[]> {
  const { data } = await apiClient.get<AppNotification[]>('/notifications');
  return data;
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  await apiClient.patch(`/notifications/${notificationId}/read`);
}
