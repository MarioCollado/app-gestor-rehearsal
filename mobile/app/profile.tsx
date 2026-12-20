import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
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
import { getMe, updateMe } from '@/features/auth/authApi';

interface TimezoneImpactBody {
  code?: string;
  impact?: { affectedWeeklyRules: number; affectedOverrides: number };
}

export default function ProfileScreen() {
  const queryClient = useQueryClient();
  const profile = useQuery({ queryKey: ['users', 'me'], queryFn: getMe });

  if (profile.isPending) {
    return <ActivityIndicator style={styles.center} />;
  }
  if (profile.isError) {
    return <Text style={styles.error}>{getApiErrorMessage(profile.error)}</Text>;
  }

  // El formulario se monta con los datos ya cargados; no hace falta sincronizar estado con un efecto.
  return (
    <ProfileForm
      key={`${profile.data.displayName}|${profile.data.timezone}`}
      initialName={profile.data.displayName}
      initialTimezone={profile.data.timezone}
      onSaved={() => void queryClient.invalidateQueries({ queryKey: ['users', 'me'] })}
    />
  );
}

function ProfileForm(props: { initialName: string; initialTimezone: string; onSaved: () => void }) {
  const [displayName, setDisplayName] = useState(props.initialName);
  const [timezone, setTimezone] = useState(props.initialTimezone);

  const save = useMutation({
    mutationFn: (acknowledge: boolean) =>
      updateMe({
        displayName: displayName.trim(),
        timezone: timezone.trim(),
        ...(acknowledge ? { acknowledgeTimezoneReinterpretation: true } : {}),
      }),
    onSuccess: () => {
      props.onSaved();
      Alert.alert('Perfil guardado');
    },
    onError: (error) => {
      // 409 con impacto: el servidor pide confirmar el cambio de zona antes de aplicarlo (diseño 3.4).
      const body = isAxiosError(error)
        ? (error.response?.data as TimezoneImpactBody | undefined)
        : undefined;
      if (body?.code === 'TIMEZONE_CHANGE_NOT_ACKNOWLEDGED' && body.impact) {
        const { affectedWeeklyRules, affectedOverrides } = body.impact;
        Alert.alert(
          'Cambio de zona horaria',
          `Tienes ${affectedWeeklyRules} reglas semanales y ${affectedOverrides} excepciones con horas. ` +
            'Sus horas se reinterpretarán en la nueva zona. ¿Quieres continuar?',
          [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Continuar', onPress: () => save.mutate(true) },
          ],
        );
        return;
      }
      Alert.alert('No se pudo guardar', getApiErrorMessage(error));
    },
  });

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.field}>
        <Text style={styles.label}>Nombre</Text>
        <TextInput style={styles.input} value={displayName} onChangeText={setDisplayName} />
      </View>
      <View style={styles.field}>
        <Text style={styles.label}>Zona horaria (IANA, p. ej. Europe/Madrid)</Text>
        <TextInput
          style={styles.input}
          value={timezone}
          onChangeText={setTimezone}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>
      <Pressable
        style={styles.button}
        onPress={() => save.mutate(false)}
        disabled={save.isPending || displayName.trim() === ''}
      >
        {save.isPending ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Guardar</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 16, backgroundColor: '#ffffff' },
  center: { flex: 1 },
  error: { color: '#b91c1c', padding: 20 },
  field: { gap: 4 },
  label: { fontSize: 14, color: '#374151' },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 10, fontSize: 16 },
  button: { backgroundColor: '#111827', borderRadius: 8, padding: 14, alignItems: 'center' },
  buttonText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
});
