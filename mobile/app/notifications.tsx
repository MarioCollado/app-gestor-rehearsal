import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, type Href } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateView';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import {
  listNotifications,
  markNotificationRead,
  type AppNotification,
  type NotificationType,
} from '@/features/notifications/notificationsApi';
import { formatTime } from '@/lib/dates';
import { fontSize, hitSize, radius, space, type ThemeColors } from '@/theme/tokens';

const TITLES: Record<NotificationType, string> = {
  REHEARSAL_CONFIRMED: 'Ensayo confirmado',
  REHEARSAL_CANCELLED: 'Ensayo cancelado',
  REHEARSAL_MODIFIED: 'Ensayo modificado',
  PARTICIPANT_LEFT: 'Alguien ha salido del grupo',
};

export default function NotificationsScreen() {
  const styles = useThemedStyles(makeStyles);
  const queryClient = useQueryClient();
  const notifications = useQuery({ queryKey: ['notifications'], queryFn: listNotifications });
  const markRead = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
    onError: (error) => Alert.alert('No se pudo marcar como leída', getApiErrorMessage(error)),
  });

  if (notifications.isPending) return <LoadingState />;
  if (notifications.isError)
    return <ErrorState message={getApiErrorMessage(notifications.error)} />;

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.container}
      data={notifications.data}
      keyExtractor={(item) => item.id}
      ListEmptyComponent={<EmptyState message="No tienes notificaciones." />}
      renderItem={({ item }) => (
        <NotificationCard
          item={item}
          onRead={() => {
            if (!item.readAt) markRead.mutate(item.id);
          }}
        />
      )}
    />
  );
}

function NotificationCard({ item, onRead }: { item: AppNotification; onRead: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const [focused, setFocused] = useState(false);
  const startsAt = item.payload.startsAt ? new Date(item.payload.startsAt) : null;
  const { bandId, rehearsalId } = item.payload;
  const card = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={TITLES[item.type]}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.item,
        !item.readAt && styles.unread,
        focused && styles.focused,
        pressed && styles.focused,
      ]}
      onPress={onRead}
    >
      <Text style={styles.title}>{TITLES[item.type]}</Text>
      {startsAt ? (
        <Text style={styles.meta}>
          {startsAt.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
          {' · '}
          {formatTime(item.payload.startsAt ?? '')}
        </Text>
      ) : null}
      <Text style={styles.meta}>{new Date(item.createdAt).toLocaleString('es-ES')}</Text>
    </Pressable>
  );
  return bandId && rehearsalId ? (
    <Link href={`/bands/${bandId}/rehearsal/${rehearsalId}` as Href} asChild>
      {card}
    </Link>
  ) : (
    card
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    container: { padding: space.lg, gap: space.md, flexGrow: 1 },
    item: {
      minHeight: hitSize,
      padding: space.lg,
      gap: space.xs,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
    },
    unread: { borderColor: c.borderStrong, backgroundColor: c.surfaceSecondary },
    focused: { borderColor: c.textPrimary },
    title: { fontSize: fontSize.body, fontWeight: '600', color: c.textPrimary },
    meta: { fontSize: fontSize.caption, color: c.textSecondary },
  });
}
