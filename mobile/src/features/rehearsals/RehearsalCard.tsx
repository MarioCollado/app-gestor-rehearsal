import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { useTheme } from '@/theme/ThemeProvider';
import { formatTime } from '@/lib/dates';
import { fontSize, radius, space, type ThemeColors } from '@/theme/tokens';
import type { RehearsalSummary } from './rehearsalsApi';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

/** Icono y color por estado: verde confirmado, amarillo pendiente, rojo cancelado, negro caducado. */
function statusVisual(
  rehearsal: RehearsalSummary,
  c: ThemeColors,
): { icon: IconName; color: string } {
  if (rehearsal.status === 'CANCELLED') return { icon: 'close-circle', color: c.danger };
  if (rehearsal.status === 'CONFIRMED') return { icon: 'checkmark-circle', color: c.success };
  if (rehearsal.expired) return { icon: 'ellipse', color: c.neutral };
  return { icon: 'ellipse', color: c.warning };
}

function statusText(rehearsal: RehearsalSummary): string {
  if (rehearsal.status === 'CANCELLED') return 'Cancelado';
  if (rehearsal.status === 'CONFIRMED') return 'Confirmado';
  if (rehearsal.expired) return 'Caducado';
  return rehearsal.myResponse === 'PENDING' ? 'Tu respuesta pendiente' : 'Propuesto';
}

/**
 * Un día con los ensayos de la banda. Compacto y centrado: solo icono de estado y hora;
 * el detalle se ve al pulsar cada franja. Si hay muchas, se desplazan en horizontal.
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
  const { colors } = useTheme();
  return (
    <View style={styles.card}>
      <Text style={styles.day}>{dayLabel}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {rehearsals.map((rehearsal) => {
          const visual = statusVisual(rehearsal, colors);
          return (
            <Pressable
              key={rehearsal.id}
              accessibilityRole="button"
              accessibilityLabel={`${formatTime(rehearsal.startsAt)} a ${formatTime(rehearsal.endsAt)}, ${statusText(rehearsal)}`}
              onPress={() => onOpen(rehearsal.id)}
              style={({ pressed }) => [styles.slot, pressed && styles.pressed]}
            >
              <Ionicons name={visual.icon} size={14} color={visual.color} />
              <Text style={styles.time}>{formatTime(rehearsal.startsAt)}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    card: {
      paddingVertical: space.md,
      paddingHorizontal: space.md,
      gap: space.sm,
      alignItems: 'center',
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
    },
    day: {
      fontSize: fontSize.caption,
      fontWeight: '600',
      color: c.textSecondary,
      textTransform: 'capitalize',
    },
    row: { flexGrow: 1, justifyContent: 'center', gap: space.sm },
    slot: {
      minHeight: 36,
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.xs,
      paddingVertical: space.xs,
      paddingHorizontal: space.md,
      borderRadius: 999,
      backgroundColor: c.surfaceSecondary,
    },
    pressed: { opacity: 0.75 },
    time: { fontSize: fontSize.caption, fontWeight: '600', color: c.textPrimary },
  });
}
