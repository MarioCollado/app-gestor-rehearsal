import { useMutation } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { Button } from '@/components/ui/Button';
import { DateField, TimeField } from '@/components/ui/PickerFields';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import {
  modifyRehearsal,
  proposeRehearsal,
  type ModifyInput,
  type ProposeInput,
  type RehearsalDetail,
} from '@/features/rehearsals/rehearsalsApi';
import { formatTime, hhmmToMinutes, minutesToHhmm, toIsoDate } from '@/lib/dates';
import { fontSize, hitSize, radius, space, type ThemeColors } from '@/theme/tokens';

interface Props {
  bandId: string;
  rehearsal: RehearsalDetail;
  onSaved: () => void;
  /** 412: el ensayo cambió en el servidor mientras editabas. */
  onConflict: () => void;
  onCancel: () => void;
}

type Slot = { id: number; start: string; end: string };

let nextSlotId = 1;
const newSlot = (start = '', end = ''): Slot => ({ id: nextSlotId++, start, end });

/** Instante ISO a partir de fecha local (YYYY-MM-DD) y minutos del día. */
function toInstant(isoDate: string, minute: number): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return null;
  return new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    Math.floor(minute / 60),
    minute % 60,
  ).toISOString();
}

/** Devuelve el mensaje de error de las franjas, o null si todas son válidas y no se solapan. */
function validateSlots(slots: { start: number | null; end: number | null }[]): string | null {
  for (const slot of slots) {
    if (slot.start === null || slot.end === null || slot.end <= slot.start) {
      return 'Cada franja necesita una hora de inicio y otra de fin posterior.';
    }
  }
  const sorted = [...slots].sort((a, b) => (a.start as number) - (b.start as number));
  for (let i = 1; i < sorted.length; i++) {
    if ((sorted[i].start as number) < (sorted[i - 1].end as number)) {
      return 'Las franjas del mismo día no pueden solaparse.';
    }
  }
  return null;
}

export function RehearsalEditForm({ bandId, rehearsal, onSaved, onConflict, onCancel }: Props) {
  const styles = useThemedStyles(makeStyles);
  const [date, setDate] = useState(toIsoDate(new Date(rehearsal.startsAt)));
  const [start, setStart] = useState(formatTime(rehearsal.startsAt));
  const [end, setEnd] = useState(formatTime(rehearsal.endsAt));
  const [extraSlots, setExtraSlots] = useState<Slot[]>([]);
  const [location, setLocation] = useState(rehearsal.location ?? '');
  const [description, setDescription] = useState(rehearsal.description ?? '');
  const [localError, setLocalError] = useState<string | null>(null);

  const updateExtra = (slotId: number, patch: Partial<Slot>) =>
    setExtraSlots((current) => current.map((s) => (s.id === slotId ? { ...s, ...patch } : s)));

  const mutation = useMutation({
    mutationFn: async () => {
      const startMinute = hhmmToMinutes(start);
      const endMinute = hhmmToMinutes(end);
      const extras = extraSlots.map((slot) => ({
        start: hhmmToMinutes(slot.start),
        end: hhmmToMinutes(slot.end),
      }));
      const error = validateSlots([{ start: startMinute, end: endMinute }, ...extras]);
      if (error) throw new Error(error);

      const day = date.trim();
      const startsAt = toInstant(day, startMinute as number);
      const endsAt = toInstant(day, endMinute as number);
      if (!startsAt || !endsAt) throw new Error('Revisa la fecha del ensayo.');

      // La franja principal modifica este ensayo: solo se envían los campos que cambian.
      const input: ModifyInput = {};
      if (new Date(startsAt).getTime() !== new Date(rehearsal.startsAt).getTime()) {
        input.startsAt = startsAt;
      }
      if (new Date(endsAt).getTime() !== new Date(rehearsal.endsAt).getTime()) {
        input.endsAt = endsAt;
      }
      if (location.trim() !== (rehearsal.location ?? '')) input.location = location.trim();
      if (description.trim() !== (rehearsal.description ?? '')) {
        input.description = description.trim();
      }
      if (Object.keys(input).length > 0) {
        await modifyRehearsal(rehearsal.id, rehearsal.version, input);
      }

      // Cada franja adicional crea un ensayo nuevo del mismo grupo, mismo día, mismo lugar.
      for (const extra of extras) {
        const proposal: ProposeInput = {
          startsAt: toInstant(day, extra.start as number) as string,
          endsAt: toInstant(day, extra.end as number) as string,
          location: location.trim() || undefined,
          description: description.trim() || undefined,
        };
        await proposeRehearsal(bandId, proposal);
      }
      return extras.length;
    },
    onSuccess: () => onSaved(),
    onError: (error) => {
      if (isAxiosError(error) && error.response?.status === 412) {
        onConflict();
        return;
      }
      if (error instanceof Error && !isAxiosError(error)) {
        setLocalError(error.message);
        return;
      }
      setLocalError(getApiErrorMessage(error));
    },
  });

  return (
    <View style={styles.form}>
      <DateField label="Fecha" value={date} onChange={setDate} />
      <TimeField label="Inicio" value={start} onChange={setStart} />
      <TimeField label="Fin" value={end} onChange={setEnd} />

      {extraSlots.map((slot, index) => (
        <View key={slot.id} style={styles.extra}>
          <Text style={styles.label}>Franja adicional {index + 1}</Text>
          <TimeField
            label="Inicio"
            value={slot.start}
            onChange={(value) => updateExtra(slot.id, { start: value })}
          />
          <TimeField
            label="Fin"
            value={slot.end}
            onChange={(value) => updateExtra(slot.id, { end: value })}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Quitar franja adicional ${index + 1}`}
            onPress={() => setExtraSlots((current) => current.filter((s) => s.id !== slot.id))}
            style={styles.remove}
          >
            <Text style={styles.removeText}>Quitar franja</Text>
          </Pressable>
        </View>
      ))}

      <Pressable
        accessibilityRole="button"
        onPress={() =>
          setExtraSlots((current) => [
            ...current,
            newSlot(minutesToHhmm(19 * 60), minutesToHhmm(21 * 60)),
          ])
        }
        style={styles.addSlot}
      >
        <Text style={styles.addSlotText}>+ Añadir otra franja</Text>
      </Pressable>

      <View style={styles.field}>
        <Text style={styles.label}>Lugar</Text>
        <TextInput style={styles.input} value={location} onChangeText={setLocation} />
      </View>
      <View style={styles.field}>
        <Text style={styles.label}>Descripción</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          value={description}
          onChangeText={setDescription}
          multiline
        />
      </View>

      {localError ? <Text style={styles.error}>{localError}</Text> : null}

      <View style={styles.actions}>
        <Button
          label="Cancelar"
          variant="secondary"
          onPress={onCancel}
          disabled={mutation.isPending}
        />
        <Button
          label="Guardar cambios"
          onPress={() => mutation.mutate()}
          loading={mutation.isPending}
          disabled={mutation.isPending}
        />
      </View>
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    form: { gap: space.md, marginTop: space.sm },
    field: { gap: space.xs },
    label: { fontSize: fontSize.label, color: c.textSecondary },
    input: {
      minHeight: hitSize,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: radius.control,
      paddingHorizontal: space.md,
      paddingVertical: space.sm,
      fontSize: fontSize.body,
      color: c.textPrimary,
      backgroundColor: c.surface,
    },
    multiline: { minHeight: 80, textAlignVertical: 'top' },
    extra: {
      gap: space.sm,
      padding: space.md,
      borderRadius: radius.control,
      borderWidth: 1,
      borderColor: c.border,
    },
    remove: { alignSelf: 'flex-start', minHeight: hitSize, justifyContent: 'center' },
    removeText: { color: c.danger, fontSize: fontSize.label, fontWeight: '600' },
    addSlot: { minHeight: hitSize, justifyContent: 'center' },
    addSlotText: { color: c.primary, fontSize: fontSize.body, fontWeight: '600' },
    error: { color: c.danger, fontSize: fontSize.caption },
    actions: { flexDirection: 'row', gap: space.sm },
  });
}
