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
  const queryClient = useQueryClient();
  const rules = useQuery({ queryKey: ['availability', 'rules'], queryFn: listRules });

  if (rules.isPending) {
    return <ActivityIndicator style={styles.center} />;
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.hint}>
        Indica tu disponibilidad semanal. Los días sin declarar no cuentan como libres.
      </Text>
      {rules.isError ? <Text style={styles.error}>{getApiErrorMessage(rules.error)}</Text> : null}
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
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.saveText}>Guardar</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12, backgroundColor: '#ffffff' },
  center: { flex: 1 },
  hint: { color: '#6b7280', fontSize: 13 },
  error: { color: '#b91c1c', fontSize: 13 },
  card: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 10, padding: 12, gap: 8 },
  dayLabel: { fontSize: 16, fontWeight: '600', color: '#111827' },
  modes: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  chip: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  chipActive: { backgroundColor: '#111827', borderColor: '#111827' },
  chipText: { color: '#374151', fontSize: 13 },
  chipTextActive: { color: '#ffffff' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 8,
    fontSize: 15,
  },
  dash: { color: '#6b7280' },
  save: { backgroundColor: '#111827', borderRadius: 8, padding: 10, alignItems: 'center' },
  saveText: { color: '#ffffff', fontWeight: '600' },
});
