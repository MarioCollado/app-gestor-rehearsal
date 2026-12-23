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
import { formatTime, formatWeekdayDate } from '@/lib/dates';
import { fontSize, hitSize, radius, space, type ThemeColors } from '@/theme/tokens';

const TITLES: Record<NotificationType, string> = {
  REHEARSAL_CONFIRMED: 'Ensayo confirmado',
  REHEARSAL_CANCELLED: 'Ensayo cancelado',
  REHEARSAL_MODIFIED: 'Ensayo modificado',
  PARTICIPANT_LEFT: 'Alguien ha salido del grupo',
  FRIEND_REQUEST: 'Nueva solicitud de amistad',
  FRIEND_ACCEPTED: 'Solicitud de amistad aceptada',
  BAND_INVITATION: 'Invitación a un grupo',
};

function describe(item: AppNotification): string | null {
  const name = typeof item.payload.name === 'string' ? item.payload.name : 'Alguien';
  const bandName = typeof item.payload.bandName === 'string' ? item.payload.bandName : 'un grupo';
  switch (item.type) {
    case 'FRIEND_REQUEST':
      return `${name} te ha enviado una solicitud de amistad.`;
    case 'FRIEND_ACCEPTED':
      return `${name} ha aceptado tu solicitud de amistad.`;
    case 'BAND_INVITATION':
      return `Te han invitado al grupo ${bandName}.`;
    default:
      return null;
  }
}

function linkFor(item: AppNotification): Href | null {
  const { bandId, rehearsalId } = item.payload;
  if (item.type === 'FRIEND_REQUEST' || item.type === 'FRIEND_ACCEPTED') return '/friends';
  if (item.type === 'BAND_INVITATION') return '/bands';
  if (bandId && rehearsalId) return `/bands/${bandId}/rehearsal/${rehearsalId}` as Href;
  return null;
}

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
  const text = describe(item);
  const href = linkFor(item);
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
      {text ? <Text style={styles.body}>{text}</Text> : null}
      {startsAt ? (
        <Text style={styles.meta}>
          {formatWeekdayDate(item.payload.startsAt ?? '')}
          {' · '}
          {formatTime(item.payload.startsAt ?? '')}
        </Text>
      ) : null}
      <Text style={styles.meta}>{new Date(item.createdAt).toLocaleString('es-ES')}</Text>
    </Pressable>
  );
  return href ? (
    <Link href={href} asChild>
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
    body: { fontSize: fontSize.bodySmall, color: c.textPrimary },
    meta: { fontSize: fontSize.caption, color: c.textSecondary },
  });
}
