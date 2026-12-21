import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { formatTime } from '@/lib/dates';
import { fontSize, hitSize, radius, space, type ThemeColors } from '@/theme/tokens';
import type { RehearsalSummary } from './rehearsalsApi';

function statusLabel(rehearsal: RehearsalSummary): string {
  if (rehearsal.status === 'CANCELLED') return 'Cancelado';
  if (rehearsal.status === 'CONFIRMED') return 'Confirmado';
  if (rehearsal.expired) return 'Caducado';
  return 'Propuesto';
}

/** Tarjeta de ensayo: fecha a la izquierda, hora y estado a la derecha. */
export function RehearsalCard({
  rehearsal,
  onPress,
}: {
  rehearsal: RehearsalSummary;
  onPress: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const start = new Date(rehearsal.startsAt);
  const confirmed = rehearsal.status === 'CONFIRMED';
  const cancelled = rehearsal.status === 'CANCELLED';
  const needsAnswer = rehearsal.status === 'PROPOSED' && rehearsal.myResponse === 'PENDING';
  const label = statusLabel(rehearsal);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${start.toLocaleDateString('es-ES')}, ${formatTime(rehearsal.startsAt)} a ${formatTime(rehearsal.endsAt)}, ${label}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed, cancelled && styles.muted]}
    >
      <View style={styles.dateBlock}>
        <Text style={styles.weekday}>
          {start.toLocaleDateString('es-ES', { weekday: 'short' })}
        </Text>
        <Text style={styles.day}>{start.getDate()}</Text>
        <Text style={styles.weekday}>{start.toLocaleDateString('es-ES', { month: 'short' })}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.time}>
          {formatTime(rehearsal.startsAt)} – {formatTime(rehearsal.endsAt)}
        </Text>
        <Text style={[styles.status, confirmed && styles.confirmed, needsAnswer && styles.warning]}>
          {needsAnswer ? 'Tu respuesta pendiente' : label}
        </Text>
      </View>
    </Pressable>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    card: {
      minHeight: hitSize,
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.lg,
      padding: space.md,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
    },
    pressed: { opacity: 0.85 },
    muted: { opacity: 0.6 },
    dateBlock: {
      width: 64,
      alignItems: 'center',
      paddingVertical: space.sm,
      borderRadius: radius.control,
      backgroundColor: c.surfaceSecondary,
    },
    weekday: { fontSize: fontSize.meta, color: c.textSecondary, textTransform: 'capitalize' },
    day: { fontSize: fontSize.title, fontWeight: '700', color: c.textPrimary },
    info: { flex: 1, gap: space.xs },
    time: { fontSize: fontSize.body, fontWeight: '600', color: c.textPrimary },
    status: { fontSize: fontSize.caption, color: c.textSecondary },
    confirmed: { color: c.confirmed },
    warning: { color: c.warning },
  });
}
