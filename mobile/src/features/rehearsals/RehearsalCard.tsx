import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { formatTime } from '@/lib/dates';
import { fontSize, hitSize, radius, space, type ThemeColors } from '@/theme/tokens';
import type { RehearsalSummary } from './rehearsalsApi';

/** Emoji de estado: ✅ confirmado, 🟡 pendiente, 🔴 cancelado, ⚫ caducado. */
export function statusEmoji(rehearsal: RehearsalSummary): string {
  if (rehearsal.status === 'CANCELLED') return '🔴';
  if (rehearsal.status === 'CONFIRMED') return '✅';
  if (rehearsal.expired) return '⚫';
  return '🟡';
}

function statusText(rehearsal: RehearsalSummary): string {
  if (rehearsal.status === 'CANCELLED') return 'Cancelado';
  if (rehearsal.status === 'CONFIRMED') return 'Confirmado';
  if (rehearsal.expired) return 'Caducado';
  return rehearsal.myResponse === 'PENDING' ? 'Tu respuesta pendiente' : 'Propuesto';
}

/**
 * Tarjeta de un día con todos los ensayos de la banda en esa fecha.
 * Si hay muchos, se desplazan en horizontal.
 */
export function RehearsalDayCard({
  dayLabel,
  rehearsals,
  onOpen,
}: {
  dayLabel: string;
  rehearsals: RehearsalSummary[];
  onOpen: (rehearsalId: string) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.card}>
      <Text style={styles.day}>{dayLabel}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {rehearsals.map((rehearsal) => (
          <Pressable
            key={rehearsal.id}
            accessibilityRole="button"
            accessibilityLabel={`${formatTime(rehearsal.startsAt)} a ${formatTime(rehearsal.endsAt)}, ${statusText(rehearsal)}`}
            onPress={() => onOpen(rehearsal.id)}
            style={({ pressed }) => [styles.slot, pressed && styles.pressed]}
          >
            <Text style={styles.emoji}>{statusEmoji(rehearsal)}</Text>
            <View>
              <Text style={styles.time}>
                {formatTime(rehearsal.startsAt)} – {formatTime(rehearsal.endsAt)}
              </Text>
              <Text style={styles.status}>{statusText(rehearsal)}</Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    card: {
      padding: space.md,
      gap: space.sm,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
    },
    day: {
      fontSize: fontSize.body,
      fontWeight: '700',
      color: c.textPrimary,
      textTransform: 'capitalize',
    },
    row: { gap: space.sm },
    slot: {
      minHeight: hitSize,
      minWidth: 170,
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      padding: space.md,
      borderRadius: radius.control,
      backgroundColor: c.surfaceSecondary,
    },
    pressed: { opacity: 0.8 },
    emoji: { fontSize: 20 },
    time: { fontSize: fontSize.body, fontWeight: '600', color: c.textPrimary },
    status: { fontSize: fontSize.caption, color: c.textSecondary },
  });
}
