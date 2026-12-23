import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TextField } from '@/components/ui/TextField';
import { TimeField } from '@/components/ui/PickerFields';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { getMatches } from '@/features/calendar/calendarApi';
import { proposeRehearsal, type RehearsalDetail } from '@/features/rehearsals/rehearsalsApi';
import {
  formatDateDMY,
  formatTime,
  formatWeekdayDate,
  hhmmToMinutes,
  toIsoDate,
} from '@/lib/dates';
import { fontSize, hitSize, radius, space, type ThemeColors } from '@/theme/tokens';

type Slot = { id: number; start: string; end: string };

let nextSlotId = 1;
/** Duración máxima de un ensayo propuesto. */
const MAX_REHEARSAL_MINUTES = 240;
/** Horario laborable en el que se sugieren ensayos (hora local). */
const WORKDAY_START_MINUTES = 9 * 60;
const WORKDAY_END_MINUTES = 22 * 60;
const MIN_SUGGESTION_MINUTES = 60;

/** Trocea un hueco libre en bloques de hasta 4 h dentro del horario laborable. */
function suggestionBlocks(startIso: string, endIso: string): { start: string; end: string }[] {
  const start = new Date(startIso);
  const dayStart = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const workStart = dayStart.getTime() + WORKDAY_START_MINUTES * 60_000;
  const workEnd = dayStart.getTime() + WORKDAY_END_MINUTES * 60_000;
  let cursor = Math.max(new Date(startIso).getTime(), workStart);
  const limit = Math.min(new Date(endIso).getTime(), workEnd);
  const blocks: { start: string; end: string }[] = [];
  while (limit - cursor >= MIN_SUGGESTION_MINUTES * 60_000) {
    const blockEnd = Math.min(cursor + MAX_REHEARSAL_MINUTES * 60_000, limit);
    blocks.push({
      start: new Date(cursor).toISOString(),
      end: new Date(blockEnd).toISOString(),
    });
    cursor = blockEnd;
  }
  return blocks;
}

const newSlot = (): Slot => ({ id: nextSlotId++, start: '', end: '' });

/** Convierte la fecha elegida y un intervalo en minutos a instantes ISO en la zona del dispositivo. */
function toInstants(day: Date, startMinute: number, endMinute: number) {
  const at = (minute: number) =>
    new Date(
      day.getFullYear(),
      day.getMonth(),
      day.getDate(),
      Math.floor(minute / 60),
      minute % 60,
    ).toISOString();
  return { startsAt: at(startMinute), endsAt: at(endMinute) };
}

const WEEKDAY_SHORT = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MONTH_SHORT = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

export default function ProposeRehearsalScreen() {
  const styles = useThemedStyles(makeStyles);
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [date, setDate] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), today.getDate());
  });
  const [showPicker, setShowPicker] = useState(false);
  const [slots, setSlots] = useState<Slot[]>([newSlot()]);
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  // Sugerencias: huecos en los que coinciden las disponibilidades de todos los que han declarado,
  // ya descontados los ensayos agendados en cualquiera de sus grupos.
  const [range] = useState(() => {
    const now = new Date();
    return {
      from: toIsoDate(now),
      to: toIsoDate(new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000)),
    };
  });
  const suggestions = useQuery({
    queryKey: ['matches', id, range.from, range.to],
    queryFn: () => getMatches(id, range.from, range.to),
  });
  const suggestionItems = (suggestions.data ?? [])
    .flatMap((day) =>
      day.declaredOverlap.flatMap((span) =>
        suggestionBlocks(span.start, span.end).map((block) => {
          const from = new Date(block.start).getTime();
          const to = new Date(block.end).getTime();
          const clashes = day.conflicts.filter(
            (c) => new Date(c.start).getTime() < to && new Date(c.end).getTime() > from,
          );
          return {
            key: `${day.date}-${block.start}`,
            span: block,
            // Primero los días en los que todos han declarado su disponibilidad.
            complete: day.declaration.complete,
            clashBands: [...new Set(clashes.map((c) => c.bandName))],
          };
        }),
      ),
    )
    .sort((a, b) => Number(b.complete) - Number(a.complete))
    .slice(0, 8);
  const someoneMissing = (suggestions.data ?? []).some((day) => !day.declaration.complete);

  const pickSuggestion = (start: string, end: string) => {
    const when = new Date(start);
    setDate(new Date(when.getFullYear(), when.getMonth(), when.getDate()));
    setSlots([{ ...newSlot(), start: formatTime(start), end: formatTime(end) }]);
  };

  const updateSlot = (slotId: number, patch: Partial<Slot>) =>
    setSlots((current) => current.map((s) => (s.id === slotId ? { ...s, ...patch } : s)));

  const onDateChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setShowPicker(false);
    if (event.type === 'set' && selected) {
      setDate(new Date(selected.getFullYear(), selected.getMonth(), selected.getDate()));
    }
  };

  const mutation = useMutation({
    mutationFn: async () => {
      // Valida todas las franjas antes de crear nada.
      const intervals = slots.map((slot) => ({
        start: hhmmToMinutes(slot.start),
        end: hhmmToMinutes(slot.end),
      }));
      if (intervals.some((i) => i.start === null || i.end === null || i.end <= i.start)) {
        throw new Error(
          'Revisa las horas: usa intervalos de 15 minutos y que el fin sea posterior al inicio.',
        );
      }
      if (intervals.some((i) => (i.end as number) - (i.start as number) > MAX_REHEARSAL_MINUTES)) {
        throw new Error('Un ensayo dura como máximo 4 horas. Divídelo en varias franjas.');
      }
      const sorted = [...intervals].sort((a, b) => (a.start as number) - (b.start as number));
      for (let i = 1; i < sorted.length; i++) {
        if ((sorted[i].start as number) < (sorted[i - 1].end as number)) {
          throw new Error('Hay franjas que se solapan. Ajusta las horas.');
        }
      }

      const created: RehearsalDetail[] = [];
      try {
        for (const interval of intervals) {
          const rehearsal = await proposeRehearsal(id, {
            ...toInstants(date, interval.start as number, interval.end as number),
            location: location.trim() || undefined,
            description: description.trim() || undefined,
          });
          created.push(rehearsal);
        }
      } catch (error) {
        if (created.length > 0) {
          throw new Error(
            `Se crearon ${created.length} de ${intervals.length} ensayos. ${getApiErrorMessage(error)}`,
          );
        }
        throw error;
      } finally {
        void queryClient.invalidateQueries({ queryKey: ['rehearsals', id] });
      }
      return created;
    },
    onSuccess: (created) => {
      const warnings = created.flatMap((r) => r.warnings.map((w) => w.message));
      if (warnings.length > 0) {
        Alert.alert('Ensayo creado', warnings.map((w) => `• ${w}`).join('\n'));
      }
      if (created.length === 1) {
        router.replace(`/bands/${id}/rehearsal/${created[0].id}` as Href);
      } else {
        router.replace(`/bands/${id}` as Href);
      }
    },
    onError: (error) => setLocalError(getApiErrorMessage(error)),
  });

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Card>
        <Text style={styles.label}>Fecha</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Fecha ${formatDateDMY(date)}, cambiar`}
          style={styles.dateButton}
          onPress={() => setShowPicker(true)}
        >
          <Text style={styles.dateText}>{formatDateDMY(date)}</Text>
        </Pressable>
        {showPicker ? (
          <DateTimePicker
            value={date}
            mode="date"
            minimumDate={new Date()}
            onChange={onDateChange}
          />
        ) : null}
      </Card>

      <Card>
        <Text style={styles.label}>Sugerencias para agendar</Text>
        {suggestions.isPending ? <Text style={styles.hint}>Buscando huecos…</Text> : null}
        {suggestions.isError ? (
          <Text style={styles.error}>{getApiErrorMessage(suggestions.error)}</Text>
        ) : null}
        {suggestions.data && suggestionItems.length === 0 ? (
          <Text style={styles.hint}>No hay huecos comunes en los próximos 14 días.</Text>
        ) : null}
        {someoneMissing ? (
          <Text style={styles.hint}>Algunos miembros aún no han declarado su disponibilidad.</Text>
        ) : null}
        <View style={styles.suggestions}>
          {suggestionItems.map((item) => (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              accessibilityLabel={`Usar ${formatWeekdayDate(item.span.start)} de ${formatTime(item.span.start)} a ${formatTime(item.span.end)}`}
              style={({ pressed }) => [styles.suggestion, pressed && styles.suggestionPressed]}
              onPress={() => pickSuggestion(item.span.start, item.span.end)}
            >
              <Text style={styles.suggestionWeekday}>
                {WEEKDAY_SHORT[new Date(item.span.start).getDay()]}
              </Text>
              <Text style={styles.suggestionDay}>{new Date(item.span.start).getDate()}</Text>
              <Text style={styles.suggestionMonth}>
                {MONTH_SHORT[new Date(item.span.start).getMonth()]}
              </Text>
              <Text style={styles.suggestionTime}>
                {formatTime(item.span.start)}–{formatTime(item.span.end)}
              </Text>
              {item.clashBands.length > 0 ? (
                <Text style={styles.suggestionClash} numberOfLines={2}>
                  Choca con {item.clashBands.join(', ')}
                </Text>
              ) : null}
            </Pressable>
          ))}
        </View>
      </Card>

      <Card>
        <Text style={styles.label}>Franjas horarias</Text>
        {slots.map((slot, index) => (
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
                accessibilityLabel={`Quitar franja ${index + 1}`}
                style={styles.remove}
                onPress={() => setSlots((current) => current.filter((s) => s.id !== slot.id))}
              >
                <Text style={styles.removeText}>Quitar franja</Text>
              </Pressable>
            ) : null}
          </View>
        ))}
        <Button
          label="Añadir otra franja"
          variant="secondary"
          onPress={() => setSlots((current) => [...current, newSlot()])}
        />
      </Card>

      <Card>
        <TextField label="Lugar" optional value={location} onChangeText={setLocation} />
        <TextField
          label="Descripción"
          optional
          multiline
          value={description}
          onChangeText={setDescription}
        />
      </Card>

      {localError ? (
        <Text style={styles.error} accessibilityRole="alert">
          {localError}
        </Text>
      ) : null}

      <Button
        label="Agendar un ensayo"
        onPress={() => mutation.mutate()}
        loading={mutation.isPending}
      />
    </ScrollView>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    hint: { fontSize: fontSize.caption, color: c.textSecondary },
    suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm },
    suggestion: {
      width: 88,
      minHeight: hitSize,
      alignItems: 'center',
      paddingVertical: space.sm,
      paddingHorizontal: space.xs,
      gap: 2,
      borderRadius: radius.card,
      backgroundColor: 'rgba(22, 163, 74, 0.14)',
      borderWidth: 1,
      borderColor: 'rgba(22, 163, 74, 0.7)',
      ...Platform.select({
        ios: {
          shadowColor: '#15803D',
          shadowOpacity: 0.18,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 2 },
        },
        android: { elevation: 0 },
        default: {},
      }),
    },
    suggestionPressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
    suggestionWeekday: {
      fontSize: fontSize.caption,
      fontWeight: '700',
      color: '#15803D',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    suggestionDay: { fontSize: fontSize.title, fontWeight: '800', color: c.textPrimary },
    suggestionMonth: {
      fontSize: fontSize.caption,
      color: c.textSecondary,
      textTransform: 'lowercase',
    },
    suggestionClash: {
      fontSize: fontSize.meta,
      fontWeight: '600',
      color: '#B45309',
      textAlign: 'center',
    },
    suggestionTime: {
      fontSize: fontSize.meta,
      fontWeight: '600',
      color: '#15803D',
      marginTop: space.xs,
    },
    container: { padding: space.lg, gap: space.md, backgroundColor: c.background, flexGrow: 1 },
    label: { fontSize: fontSize.caption, color: c.textSecondary, marginBottom: space.xs },
    dateButton: {
      minHeight: hitSize,
      justifyContent: 'center',
      paddingHorizontal: space.md,
      borderRadius: radius.control,
      borderWidth: 1,
      borderColor: c.borderStrong,
      backgroundColor: c.surface,
    },
    dateText: { fontSize: fontSize.body, color: c.textPrimary, fontWeight: '500' },
    slot: { gap: space.xs, marginBottom: space.md },
    slotRow: { flexDirection: 'row', gap: space.md },
    half: { flex: 1 },
    remove: { minHeight: hitSize, justifyContent: 'center', alignSelf: 'flex-start' },
    removeText: { fontSize: fontSize.label, color: c.danger, fontWeight: '500' },
    error: { fontSize: fontSize.caption, color: c.danger },
  });
}
