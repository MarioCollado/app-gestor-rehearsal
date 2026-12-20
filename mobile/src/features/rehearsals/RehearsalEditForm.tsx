import { useMutation } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import {
  modifyRehearsal,
  type ModifyInput,
  type RehearsalDetail,
} from '@/features/rehearsals/rehearsalsApi';
import { formatTime, hhmmToMinutes, toIsoDate } from '@/lib/dates';

interface Props {
  rehearsal: RehearsalDetail;
  onSaved: () => void;
  /** 412: el ensayo cambió en el servidor mientras editabas. */
  onConflict: () => void;
  onCancel: () => void;
}

/** Construye un instante ISO a partir de fecha local y minutos del día, igual que en la propuesta. */
function toInstant(isoDate: string, minute: number): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) {
    return null;
  }
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    Math.floor(minute / 60),
    minute % 60,
  );
  return date.toISOString();
}

export function RehearsalEditForm({ rehearsal, onSaved, onConflict, onCancel }: Props) {
  const [date, setDate] = useState(toIsoDate(new Date(rehearsal.startsAt)));
  const [start, setStart] = useState(formatTime(rehearsal.startsAt));
  const [end, setEnd] = useState(formatTime(rehearsal.endsAt));
  const [location, setLocation] = useState(rehearsal.location ?? '');
  const [description, setDescription] = useState(rehearsal.description ?? '');
  const [localError, setLocalError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      const startMinute = hhmmToMinutes(start);
      const endMinute = hhmmToMinutes(end);
      const startsAt = startMinute === null ? null : toInstant(date.trim(), startMinute);
      const endsAt = endMinute === null ? null : toInstant(date.trim(), endMinute);
      if (
        !startsAt ||
        !endsAt ||
        endMinute === null ||
        startMinute === null ||
        endMinute <= startMinute
      ) {
        throw new Error(
          'Revisa la fecha (AAAA-MM-DD) y las horas: intervalos de 15 minutos y fin posterior al inicio.',
        );
      }

      // Solo se envían los campos que cambian: un guardado sin cambios no genera avisos.
      const input: ModifyInput = {};
      if (new Date(startsAt).getTime() !== new Date(rehearsal.startsAt).getTime()) {
        input.startsAt = startsAt;
      }
      if (new Date(endsAt).getTime() !== new Date(rehearsal.endsAt).getTime()) {
        input.endsAt = endsAt;
      }
      if (location.trim() !== (rehearsal.location ?? '')) {
        input.location = location.trim();
      }
      if (description.trim() !== (rehearsal.description ?? '')) {
        input.description = description.trim();
      }
      if (Object.keys(input).length === 0) {
        return null;
      }
      return modifyRehearsal(rehearsal.id, rehearsal.version, input);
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
      <Field label="Fecha (AAAA-MM-DD)" value={date} onChangeText={setDate} />
      <View style={styles.row}>
        <View style={styles.half}>
          <Field label="Inicio" value={start} onChangeText={setStart} />
        </View>
        <View style={styles.half}>
          <Field label="Fin" value={end} onChangeText={setEnd} />
        </View>
      </View>
      <Field label="Lugar" value={location} onChangeText={setLocation} />
      <Field label="Descripción" value={description} onChangeText={setDescription} multiline />

      {localError ? <Text style={styles.error}>{localError}</Text> : null}

      <View style={styles.actions}>
        <Pressable style={styles.secondary} onPress={onCancel} disabled={mutation.isPending}>
          <Text style={styles.secondaryText}>Cancelar</Text>
        </Pressable>
        <Pressable
          style={styles.primary}
          onPress={() => mutation.mutate()}
          disabled={mutation.isPending}
        >
          {mutation.isPending ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.primaryText}>Guardar cambios</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

function Field(props: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  multiline?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{props.label}</Text>
      <TextInput
        style={[styles.input, props.multiline && styles.multiline]}
        value={props.value}
        onChangeText={props.onChangeText}
        multiline={props.multiline}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 12, marginTop: 8 },
  field: { gap: 4 },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  label: { fontSize: 14, color: '#374151' },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 10, fontSize: 16 },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  error: { color: '#b91c1c', fontSize: 13 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  primary: {
    flex: 1,
    backgroundColor: '#111827',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
  },
  primaryText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
  secondary: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
  },
  secondaryText: { color: '#111827', fontSize: 16, fontWeight: '600' },
});
