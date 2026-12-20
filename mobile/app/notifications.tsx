import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import {
  listNotifications,
  markNotificationRead,
  type AppNotification,
  type NotificationType,
} from '@/features/notifications/notificationsApi';
import { formatTime } from '@/lib/dates';

const TITLES: Record<NotificationType, string> = {
  REHEARSAL_CONFIRMED: 'Ensayo confirmado',
  REHEARSAL_CANCELLED: 'Ensayo cancelado',
  REHEARSAL_MODIFIED: 'Ensayo modificado',
  PARTICIPANT_LEFT: 'Alguien ha salido del grupo',
};

export default function NotificationsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const notifications = useQuery({ queryKey: ['notifications'], queryFn: listNotifications });

  const markRead = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
    onError: (error) => Alert.alert('No se pudo marcar como leída', getApiErrorMessage(error)),
  });

  const open = (item: AppNotification) => {
    if (!item.readAt) {
      markRead.mutate(item.id);
    }
    const { bandId, rehearsalId } = item.payload;
    if (bandId && rehearsalId) {
      router.push(`/bands/${bandId}/rehearsal/${rehearsalId}` as Href);
    }
  };

  if (notifications.isPending) {
    return <ActivityIndicator style={styles.center} />;
  }
  if (notifications.isError) {
    return <Text style={styles.error}>{getApiErrorMessage(notifications.error)}</Text>;
  }

  return (
    <FlatList
      contentContainerStyle={styles.container}
      data={notifications.data}
      keyExtractor={(item) => item.id}
      ListEmptyComponent={<Text style={styles.empty}>No tienes notificaciones.</Text>}
      renderItem={({ item }) => {
        const startsAt = item.payload.startsAt ? new Date(item.payload.startsAt) : null;
        return (
          <Pressable
            style={[styles.item, !item.readAt && styles.unread]}
            onPress={() => open(item)}
          >
            <Text style={styles.title}>{TITLES[item.type]}</Text>
            {startsAt ? (
              <Text style={styles.meta}>
                {startsAt.toLocaleDateString('es-ES', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })}{' '}
                · {formatTime(item.payload.startsAt ?? '')}
              </Text>
            ) : null}
            <Text style={styles.meta}>{new Date(item.createdAt).toLocaleString('es-ES')}</Text>
          </Pressable>
        );
      }}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
    />
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: '#ffffff' },
  center: { flex: 1 },
  error: { color: '#b91c1c', padding: 20 },
  empty: { color: '#6b7280', textAlign: 'center', marginTop: 40 },
  item: { padding: 12, gap: 4, borderRadius: 8 },
  unread: { backgroundColor: '#eff6ff' },
  separator: { height: 1, backgroundColor: '#e5e7eb' },
  title: { fontSize: 15, fontWeight: '600', color: '#111827' },
  meta: { fontSize: 13, color: '#6b7280' },
});
