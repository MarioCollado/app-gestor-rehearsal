import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TextField } from '@/components/ui/TextField';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { proposeRehearsal, type RehearsalDetail } from '@/features/rehearsals/rehearsalsApi';
import { formatDateDMY, hhmmToMinutes } from '@/lib/dates';
import { fontSize, hitSize, radius, space, type ThemeColors } from '@/theme/tokens';

type Slot = { id: number; start: string; end: string };

let nextSlotId = 1;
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
        <Text style={styles.label}>Franjas horarias</Text>
        {slots.map((slot, index) => (
          <View key={slot.id} style={styles.slot}>
            <View style={styles.slotRow}>
              <View style={styles.half}>
                <TextField
                  label="Desde"
                  value={slot.start}
                  onChangeText={(value) => updateSlot(slot.id, { start: value })}
                  placeholder="19:00"
                  keyboardType="numbers-and-punctuation"
                  maxLength={5}
                />
              </View>
              <View style={styles.half}>
                <TextField
                  label="Hasta"
                  value={slot.end}
                  onChangeText={(value) => updateSlot(slot.id, { end: value })}
                  placeholder="21:00"
                  keyboardType="numbers-and-punctuation"
                  maxLength={5}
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
