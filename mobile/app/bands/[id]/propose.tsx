import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { proposeRehearsal } from '@/features/rehearsals/rehearsalsApi';
import { hhmmToMinutes } from '@/lib/dates';

export default function ProposeRehearsalScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [date, setDate] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.trim());
      const startMinute = hhmmToMinutes(start);
      const endMinute = hhmmToMinutes(end);
      if (!match || startMinute === null || endMinute === null || endMinute <= startMinute) {
        throw new Error(
          'Revisa la fecha (AAAA-MM-DD) y las horas: intervalos de 15 minutos y fin posterior al inicio.',
        );
      }
      const [year, month, day] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
      const startsAt = new Date(
        year,
        month,
        day,
        Math.floor(startMinute / 60),
        startMinute % 60,
      ).toISOString();
      const endsAt = new Date(
        year,
        month,
        day,
        Math.floor(endMinute / 60),
        endMinute % 60,
      ).toISOString();
      return proposeRehearsal(id, {
        startsAt,
        endsAt,
        location: location.trim() || undefined,
        description: description.trim() || undefined,
      });
    },
    onSuccess: (rehearsal) => {
      void queryClient.invalidateQueries({ queryKey: ['rehearsals', id] });
      if (rehearsal.warnings.length > 0) {
        Alert.alert('Propuesta creada', rehearsal.warnings.map((w) => `• ${w.message}`).join('\n'));
      }
      router.replace(`/bands/${id}/rehearsal/${rehearsal.id}` as Href);
    },
    onError: (error) => setLocalError(getApiErrorMessage(error)),
  });

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Field
        label="Fecha (AAAA-MM-DD)"
        value={date}
        onChangeText={setDate}
        placeholder="2027-01-12"
      />
      <View style={styles.row}>
        <View style={styles.half}>
          <Field label="Inicio" value={start} onChangeText={setStart} placeholder="19:00" />
        </View>
        <View style={styles.half}>
          <Field label="Fin" value={end} onChangeText={setEnd} placeholder="21:00" />
        </View>
      </View>
      <Field label="Lugar (opcional)" value={location} onChangeText={setLocation} />
      <Field
        label="Descripción (opcional)"
        value={description}
        onChangeText={setDescription}
        multiline
      />

      {localError ? <Text style={styles.error}>{localError}</Text> : null}

      <Pressable
        style={styles.button}
        onPress={() => mutation.mutate()}
        disabled={mutation.isPending}
      >
        {mutation.isPending ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Proponer ensayo</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

function Field(props: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{props.label}</Text>
      <TextInput
        style={[styles.input, props.multiline && styles.multiline]}
        value={props.value}
        onChangeText={props.onChangeText}
        placeholder={props.placeholder}
        multiline={props.multiline}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 12, backgroundColor: '#ffffff' },
  field: { gap: 4 },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  label: { fontSize: 14, color: '#374151' },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 10, fontSize: 16 },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  error: { color: '#b91c1c', fontSize: 13 },
  button: {
    backgroundColor: '#111827',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
});
