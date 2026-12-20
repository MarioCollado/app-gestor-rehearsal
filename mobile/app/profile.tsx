import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { API_BASE_URL, getAccessToken } from '@/api/client';
import { getMe, updateMe, uploadAvatar } from '@/features/auth/authApi';
import type { Gender, UserProfile } from '@/features/auth/types';

const GENDERS: { value: Gender; label: string }[] = [
  { value: 'MALE', label: 'Hombre' },
  { value: 'FEMALE', label: 'Mujer' },
  { value: 'OTHER', label: 'Otro' },
];

interface TimezoneImpactBody {
  code?: string;
  impact?: { affectedWeeklyRules: number; affectedOverrides: number };
}

export default function ProfileScreen() {
  const queryClient = useQueryClient();
  const profile = useQuery({ queryKey: ['users', 'me'], queryFn: getMe });

  const avatar = useMutation({
    mutationFn: async () => {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (result.canceled) {
        return null;
      }
      return uploadAvatar(result.assets[0].uri);
    },
    onSuccess: (updated) => {
      if (updated) {
        void queryClient.invalidateQueries({ queryKey: ['users', 'me'] });
      }
    },
    onError: (error) => Alert.alert('No se pudo subir la foto', getApiErrorMessage(error)),
  });

  if (profile.isPending) {
    return <ActivityIndicator style={styles.center} />;
  }
  if (profile.isError) {
    return <Text style={styles.error}>{getApiErrorMessage(profile.error)}</Text>;
  }

  // El formulario se monta con los datos ya cargados; al cambiar el perfil se remonta con los nuevos valores.
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <AvatarSection
        profile={profile.data}
        uploading={avatar.isPending}
        onPick={() => avatar.mutate()}
      />
      <ProfileForm
        key={JSON.stringify([
          profile.data.displayName,
          profile.data.timezone,
          profile.data.birthDate,
          profile.data.gender,
        ])}
        profile={profile.data}
        onSaved={() => void queryClient.invalidateQueries({ queryKey: ['users', 'me'] })}
      />
    </ScrollView>
  );
}

function AvatarSection(props: { profile: UserProfile; uploading: boolean; onPick: () => void }) {
  const token = getAccessToken();
  const hasAvatar = props.profile.avatarUpdatedAt !== null;
  const source = hasAvatar
    ? {
        uri: `${API_BASE_URL}/users/${props.profile.id}/avatar?v=${encodeURIComponent(props.profile.avatarUpdatedAt ?? '')}`,
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      }
    : null;

  return (
    <View style={styles.avatarRow}>
      {source ? (
        <Image source={source} style={styles.avatar} />
      ) : (
        <View style={[styles.avatar, styles.avatarEmpty]}>
          <Text style={styles.avatarInitial}>
            {props.profile.displayName.charAt(0).toUpperCase()}
          </Text>
        </View>
      )}
      <Pressable style={styles.secondary} onPress={props.onPick} disabled={props.uploading}>
        {props.uploading ? (
          <ActivityIndicator />
        ) : (
          <Text style={styles.secondaryText}>{hasAvatar ? 'Cambiar foto' : 'Añadir foto'}</Text>
        )}
      </Pressable>
    </View>
  );
}

function ProfileForm(props: { profile: UserProfile; onSaved: () => void }) {
  const [displayName, setDisplayName] = useState(props.profile.displayName);
  const [timezone, setTimezone] = useState(props.profile.timezone);
  const [birthDate, setBirthDate] = useState(props.profile.birthDate ?? '');
  const [gender, setGender] = useState<Gender | null>(props.profile.gender);

  const save = useMutation({
    mutationFn: (acknowledge: boolean) => {
      const trimmedBirth = birthDate.trim();
      if (trimmedBirth !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(trimmedBirth)) {
        throw new Error('La fecha de nacimiento debe tener formato AAAA-MM-DD.');
      }
      return updateMe({
        displayName: displayName.trim(),
        timezone: timezone.trim(),
        birthDate: trimmedBirth,
        gender: gender ?? '',
        ...(acknowledge ? { acknowledgeTimezoneReinterpretation: true } : {}),
      });
    },
    onSuccess: () => {
      props.onSaved();
      Alert.alert('Perfil guardado');
    },
    onError: (error) => {
      // Validación local de la fecha: mostrar su mensaje tal cual.
      if (error instanceof Error && !isAxiosError(error)) {
        Alert.alert('Revisa los datos', error.message);
        return;
      }
      // 409 con impacto: el servidor pide confirmar el cambio de zona antes de aplicarlo.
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
    <View style={styles.form}>
      <Field label="Nombre" value={displayName} onChangeText={setDisplayName} />
      <Field
        label="Zona horaria (IANA, p. ej. Europe/Madrid)"
        value={timezone}
        onChangeText={setTimezone}
        autoCapitalize="none"
      />
      <Field
        label={`Fecha de nacimiento (AAAA-MM-DD)${props.profile.age !== null ? ` · ${props.profile.age} años` : ''}`}
        value={birthDate}
        onChangeText={setBirthDate}
        placeholder="1995-06-15"
      />

      <View style={styles.field}>
        <Text style={styles.label}>Género</Text>
        <View style={styles.segmented}>
          {GENDERS.map((option) => (
            <Pressable
              key={option.value}
              style={[styles.segment, gender === option.value && styles.segmentActive]}
              onPress={() => setGender(gender === option.value ? null : option.value)}
            >
              <Text
                style={[styles.segmentText, gender === option.value && styles.segmentTextActive]}
              >
                {option.label}
              </Text>
            </Pressable>
          ))}
        </View>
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
    </View>
  );
}

function Field(props: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  autoCapitalize?: 'none' | 'sentences';
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{props.label}</Text>
      <TextInput
        style={styles.input}
        value={props.value}
        onChangeText={props.onChangeText}
        placeholder={props.placeholder}
        autoCapitalize={props.autoCapitalize}
        autoCorrect={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 20, backgroundColor: '#ffffff' },
  center: { flex: 1 },
  error: { color: '#b91c1c', padding: 20 },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatar: { width: 88, height: 88, borderRadius: 44 },
  avatarEmpty: { backgroundColor: '#e5e7eb', alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { fontSize: 32, fontWeight: '700', color: '#374151' },
  form: { gap: 16 },
  field: { gap: 4 },
  label: { fontSize: 14, color: '#374151' },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 10, fontSize: 16 },
  segmented: { flexDirection: 'row', gap: 8 },
  segment: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
  },
  segmentActive: { backgroundColor: '#111827', borderColor: '#111827' },
  segmentText: { color: '#111827', fontSize: 14 },
  segmentTextActive: { color: '#ffffff', fontWeight: '600' },
  secondary: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  secondaryText: { color: '#111827', fontSize: 15, fontWeight: '600' },
  button: { backgroundColor: '#111827', borderRadius: 8, padding: 14, alignItems: 'center' },
  buttonText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
});
