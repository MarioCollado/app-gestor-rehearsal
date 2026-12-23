import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { Button } from '@/components/ui/Button';
import { ErrorState, LoadingState } from '@/components/ui/StateView';
import { TimeField } from '@/components/ui/PickerFields';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { useTheme } from '@/theme/ThemeProvider';
import {
  listPersonalDays,
  listRules,
  putRule,
  type AvailabilityMode,
  type DayRule,
  type PersonalDayState,
} from '@/features/availability/availabilityApi';
import { hhmmToMinutes, minutesToHhmm, toIsoDate } from '@/lib/dates';
import { fontSize, hitSize, radius, space, type ThemeColors } from '@/theme/tokens';

const DAYS = [
  { dayOfWeek: 1, label: 'Lunes' },
  { dayOfWeek: 2, label: 'Martes' },
  { dayOfWeek: 3, label: 'Miércoles' },
  { dayOfWeek: 4, label: 'Jueves' },
  { dayOfWeek: 5, label: 'Viernes' },
  { dayOfWeek: 6, label: 'Sábado' },
  { dayOfWeek: 7, label: 'Domingo' },
];

const MODES: { mode: AvailabilityMode; label: string }[] = [
  { mode: 'ALL_DAY', label: 'Día completo libre' },
  { mode: 'INTERVALS', label: 'Franjas' },
  { mode: 'UNAVAILABLE', label: 'No puedo' },
];

type Slot = { id: number; start: string; end: string };
let slotId = 1;
const slotFrom = (start: string, end: string): Slot => ({ id: slotId++, start, end });

function stateColors(c: ThemeColors): Record<PersonalDayState, string> {
  return { FREE: c.success, PARTIAL: c.warning, BUSY: c.danger, UNDECLARED: c.neutral };
}

const STATE_LABEL: Record<PersonalDayState, string> = {
  FREE: 'Libre',
  PARTIAL: 'Parcial',
  BUSY: 'Ocupado o no puedo',
  UNDECLARED: 'Sin declarar',
};

const WEEKDAY_INITIAL = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

/** Próximos 14 días según cómo quedan tras declarar disponibilidad y agendar ensayos. */
function DayStrip() {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useTheme();
  const stateColor = stateColors(colors);
  const [range] = useState(() => {
    const start = new Date();
    const end = new Date(start);
    end.setDate(end.getDate() + 13);
    return { from: toIsoDate(start), to: toIsoDate(end) };
  });
  const days = useQuery({
    queryKey: ['availability', 'days', range.from, range.to],
    queryFn: () => listPersonalDays(range.from, range.to),
  });

  return (
    <View style={styles.strip}>
      <View style={styles.stripRow}>
        {days.data?.map((day) => {
          const date = new Date(`${day.date}T12:00:00`);
          return (
            <View
              key={day.date}
              accessibilityLabel={`${date.getDate()}: ${STATE_LABEL[day.state]}`}
              style={[styles.cell, { backgroundColor: stateColor[day.state] }]}
            >
              <Text style={styles.cellWeekday}>{WEEKDAY_INITIAL[date.getDay()]}</Text>
              <Text style={styles.cellDay}>{date.getDate()}</Text>
            </View>
          );
        })}
      </View>
      {days.isError ? <Text style={styles.error}>{getApiErrorMessage(days.error)}</Text> : null}
      <View style={styles.legend}>
        {(Object.keys(stateColor) as PersonalDayState[]).map((state) => (
          <View key={state} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: stateColor[state] }]} />
            <Text style={styles.hint}>{STATE_LABEL[state]}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Disponibilidad semanal. Se muestra dentro de Mi perfil; no tiene scroll propio. */
export function AvailabilityEditor() {
  const styles = useThemedStyles(makeStyles);
  const queryClient = useQueryClient();
  const rules = useQuery({ queryKey: ['availability', 'rules'], queryFn: listRules });

  if (rules.isPending) {
    return <LoadingState />;
  }

  return (
    <View style={styles.list}>
      <DayStrip />
      <Text style={styles.hint}>Los días sin declarar no cuentan como libres.</Text>
      {rules.isError ? <ErrorState message={getApiErrorMessage(rules.error)} /> : null}
      {DAYS.map((day) => {
        const rule = rules.data?.find((r: DayRule) => r.dayOfWeek === day.dayOfWeek);
        return (
          <DayEditor
            key={`${day.dayOfWeek}-${JSON.stringify(rule ?? null)}`}
            label={day.label}
            dayOfWeek={day.dayOfWeek}
            rule={rule}
            onSaved={() => void queryClient.invalidateQueries({ queryKey: ['availability'] })}
          />
        );
      })}
    </View>
  );
}

function DayEditor({
  label,
  dayOfWeek,
  rule,
  onSaved,
}: {
  label: string;
  dayOfWeek: number;
  rule: DayRule | undefined;
  onSaved: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const [mode, setMode] = useState<AvailabilityMode | null>(rule?.mode ?? null);
  const [slots, setSlots] = useState<Slot[]>(() =>
    rule && rule.intervals.length > 0
      ? rule.intervals.map((i) =>
          slotFrom(minutesToHhmm(i.startMinute), minutesToHhmm(i.endMinute)),
        )
      : [slotFrom('', '')],
  );
  const [localError, setLocalError] = useState<string | null>(null);

  const updateSlot = (id: number, patch: Partial<Slot>) =>
    setSlots((current) => current.map((s) => (s.id === id ? { ...s, ...patch } : s)));

  const mutation = useMutation({
    mutationFn: () => {
      if (mode === null) {
        throw new Error('Elige una opción para este día.');
      }
      if (mode !== 'INTERVALS') {
        return putRule(dayOfWeek, mode, []);
      }
      const intervals = slots.map((s) => ({
        startMinute: hhmmToMinutes(s.start),
        endMinute: hhmmToMinutes(s.end),
      }));
      if (
        intervals.some(
          (i) => i.startMinute === null || i.endMinute === null || i.endMinute <= i.startMinute,
        )
      ) {
        throw new Error('Revisa las franjas: el fin debe ser posterior al inicio.');
      }
      const valid = intervals as { startMinute: number; endMinute: number }[];
      const sorted = [...valid].sort((a, b) => a.startMinute - b.startMinute);
      for (let i = 1; i < sorted.length; i++) {
        if (sorted[i].startMinute < sorted[i - 1].endMinute) {
          throw new Error('Hay franjas que se solapan. Ajusta las horas.');
        }
      }
      return putRule(dayOfWeek, mode, valid);
    },
    onSuccess: () => {
      setLocalError(null);
      onSaved();
    },
    onError: (error) => setLocalError(getApiErrorMessage(error)),
  });

  return (
    <View style={styles.card}>
      <Text style={styles.dayLabel}>{label}</Text>
      <View style={styles.modes}>
        {MODES.map((option) => {
          const active = mode === option.mode;
          return (
            <Pressable
              key={option.mode}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => setMode(option.mode)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {mode === 'INTERVALS'
        ? slots.map((slot, index) => (
            <View key={slot.id} style={styles.slot}>
              <View style={styles.slotRow}>
                <View style={styles.half}>
                  <TimeField
                    label="Desde"
                    value={slot.start}
                    onChange={(value) => updateSlot(slot.id, { start: value })}
                  />
                </View>
                <View style={styles.half}>
                  <TimeField
                    label="Hasta"
                    value={slot.end}
                    onChange={(value) => updateSlot(slot.id, { end: value })}
                  />
                </View>
              </View>
              {slots.length > 1 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Quitar franja ${index + 1} de ${label}`}
                  style={styles.remove}
                  onPress={() => setSlots((current) => current.filter((s) => s.id !== slot.id))}
                >
                  <Text style={styles.removeText}>Quitar franja</Text>
                </Pressable>
              ) : null}
            </View>
          ))
        : null}

      {mode === 'INTERVALS' ? (
        <Button
          label="Añadir otra franja"
          variant="secondary"
          onPress={() => setSlots((current) => [...current, slotFrom('', '')])}
        />
      ) : null}

      {localError ? (
        <Text style={styles.error} accessibilityRole="alert">
          {localError}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        style={styles.save}
        onPress={() => mutation.mutate()}
        disabled={mutation.isPending}
      >
        {mutation.isPending ? (
          <ActivityIndicator color={styles.saveText.color} />
        ) : (
          <Text style={styles.saveText}>Guardar {label.toLowerCase()}</Text>
        )}
      </Pressable>
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    list: { gap: space.md },
    hint: { color: c.textSecondary, fontSize: fontSize.caption },
    strip: { gap: space.sm },
    stripRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
    cell: {
      width: '13%',
      minWidth: 38,
      flexGrow: 1,
      alignItems: 'center',
      paddingVertical: space.xs,
      borderRadius: radius.control,
    },
    cellWeekday: { color: c.onPrimary, fontSize: fontSize.caption, fontWeight: '600' },
    cellDay: { color: c.onPrimary, fontSize: fontSize.bodySmall, fontWeight: '700' },
    legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
    legendDot: { width: 10, height: 10, borderRadius: 5 },
    error: { color: c.danger, fontSize: fontSize.caption },
    card: {
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: radius.card,
      backgroundColor: c.surfaceSecondary,
      padding: space.lg,
      gap: space.md,
    },
    dayLabel: { fontSize: fontSize.body, fontWeight: '600', color: c.textPrimary },
    modes: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' },
    chip: {
      minHeight: hitSize,
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: c.borderStrong,
      borderRadius: radius.control,
      paddingHorizontal: space.md,
      backgroundColor: c.surface,
    },
    chipActive: { backgroundColor: c.primary, borderColor: c.primary },
    chipText: { color: c.textPrimary, fontSize: fontSize.label },
    chipTextActive: { color: c.onPrimary },
    slot: { gap: space.xs },
    slotRow: { flexDirection: 'row', gap: space.md },
    half: { flex: 1 },
    remove: { minHeight: hitSize, justifyContent: 'center', alignSelf: 'flex-start' },
    removeText: { fontSize: fontSize.label, color: c.danger, fontWeight: '500' },
    save: {
      minHeight: hitSize,
      backgroundColor: c.primary,
      borderRadius: radius.control,
      padding: space.sm,
      alignItems: 'center',
      justifyContent: 'center',
    },
    saveText: { color: c.onPrimary, fontWeight: '600' },
  });
}
