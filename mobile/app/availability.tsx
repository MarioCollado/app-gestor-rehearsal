import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ErrorState, LoadingState } from '@/components/ui/StateView';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { fontSize, hitSize, radius, space, type ThemeColors } from '@/theme/tokens';
import { getApiErrorMessage } from '@/api/errors';
import {
  listRules,
  putRule,
  type AvailabilityMode,
  type DayRule,
} from '@/features/availability/availabilityApi';
import { hhmmToMinutes, minutesToHhmm } from '@/lib/dates';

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
  { mode: 'ALL_DAY', label: 'Todo el día' },
  { mode: 'INTERVALS', label: 'Franja' },
  { mode: 'UNAVAILABLE', label: 'No puedo' },
];

export default function AvailabilityScreen() {
  const styles = useThemedStyles(makeStyles);
  const queryClient = useQueryClient();
  const rules = useQuery({ queryKey: ['availability', 'rules'], queryFn: listRules });

  if (rules.isPending) {
    return <LoadingState />;
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.hint}>
        Indica tu disponibilidad semanal. Los días sin declarar no cuentan como libres.
      </Text>
      {rules.isError ? <ErrorState message={getApiErrorMessage(rules.error)} /> : null}
      {DAYS.map((day) => (
        <DayEditor
          key={`${day.dayOfWeek}-${JSON.stringify(rules.data?.find((rule: DayRule) => rule.dayOfWeek === day.dayOfWeek) ?? null)}`}
          label={day.label}
          dayOfWeek={day.dayOfWeek}
          rule={rules.data?.find((rule: DayRule) => rule.dayOfWeek === day.dayOfWeek)}
          onSaved={() => void queryClient.invalidateQueries({ queryKey: ['availability'] })}
        />
      ))}
    </ScrollView>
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
  const [start, setStart] = useState(
    rule?.intervals[0] ? minutesToHhmm(rule.intervals[0].startMinute) : '',
  );
  const [end, setEnd] = useState(
    rule?.intervals[0] ? minutesToHhmm(rule.intervals[0].endMinute) : '',
  );
  const [localError, setLocalError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () => {
      if (mode === 'INTERVALS') {
        const startMinute = hhmmToMinutes(start);
        const endMinute = hhmmToMinutes(end);
        if (startMinute === null || endMinute === null || startMinute >= endMinute) {
          throw new Error('Usa horas en intervalos de 15 minutos, por ejemplo 18:00 y 21:15.');
        }
        return putRule(dayOfWeek, mode, [{ startMinute, endMinute }]);
      }
      if (mode === null) {
        throw new Error('Elige una opción para este día.');
      }
      return putRule(dayOfWeek, mode, []);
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
        {MODES.map((option) => (
          <Pressable
            key={option.mode}
            onPress={() => setMode(option.mode)}
            style={[styles.chip, mode === option.mode && styles.chipActive]}
          >
            <Text style={[styles.chipText, mode === option.mode && styles.chipTextActive]}>
              {option.label}
            </Text>
          </Pressable>
        ))}
      </View>
      {mode === 'INTERVALS' ? (
        <View style={styles.row}>
          <TextInput
            style={styles.input}
            placeholder="18:00"
            value={start}
            onChangeText={setStart}
          />
          <Text style={styles.dash}>–</Text>
          <TextInput style={styles.input} placeholder="21:00" value={end} onChangeText={setEnd} />
        </View>
      ) : null}
      {localError ? <Text style={styles.error}>{localError}</Text> : null}
      <Pressable
        style={styles.save}
        onPress={() => mutation.mutate()}
        disabled={mutation.isPending}
      >
        {mutation.isPending ? (
          <ActivityIndicator color={styles.saveText.color} />
        ) : (
          <Text style={styles.saveText}>Guardar</Text>
        )}
      </Pressable>
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    container: { flexGrow: 1, padding: space.lg, gap: space.md, backgroundColor: c.background },
    hint: { color: c.textSecondary, fontSize: fontSize.caption },
    error: { color: c.danger, fontSize: fontSize.caption },
    card: {
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: radius.card,
      backgroundColor: c.surface,
      padding: space.lg,
      gap: space.md,
    },
    dayLabel: { fontSize: fontSize.body, fontWeight: '600', color: c.textPrimary },
    modes: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' },
    chip: {
      minHeight: hitSize,
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: radius.control,
      paddingHorizontal: space.md,
    },
    chipActive: { backgroundColor: c.primary, borderColor: c.primary },
    chipText: { color: c.textPrimary, fontSize: fontSize.label },
    chipTextActive: { color: c.onPrimary },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
    input: {
      flex: 1,
      minHeight: hitSize,
      borderWidth: 1,
      borderColor: c.borderStrong,
      borderRadius: radius.control,
      padding: space.sm,
      fontSize: fontSize.bodySmall,
      color: c.textPrimary,
    },
    dash: { color: c.textSecondary },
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
