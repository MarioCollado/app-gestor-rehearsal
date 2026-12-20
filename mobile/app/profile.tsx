import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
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
import { TimezonePicker } from '@/features/auth/TimezonePicker';
import { useTheme, type ThemePreference } from '@/theme/ThemeProvider';
import { toIsoDate } from '@/lib/dates';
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

const APPEARANCE_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
  { value: 'system', label: 'Automático' },
];

function AppearanceSection() {
  const { preference, setPreference } = useTheme();
  return (
    <View style={styles.field}>
      <Text style={styles.label}>Apariencia</Text>
      <View style={styles.segmented}>
        {APPEARANCE_OPTIONS.map((option) => (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected: preference === option.value }}
            style={[styles.segment, preference === option.value && styles.segmentActive]}
            onPress={() => setPreference(option.value)}
          >
            <Text
              style={[styles.segmentText, preference === option.value && styles.segmentTextActive]}
            >
              {option.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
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
      <AppearanceSection />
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
  const [showBirthPicker, setShowBirthPicker] = useState(false);
  const [showTimezonePicker, setShowTimezonePicker] = useState(false);

  const today = new Date();
  const oldestBirth = new Date(today.getFullYear() - 120, today.getMonth(), today.getDate());
  const youngestBirth = new Date(today.getFullYear() - 13, today.getMonth(), today.getDate());
  // Mediodía local: evita que un cambio de zona desplace el día al formatearlo.
  const birthValue = birthDate ? new Date(`${birthDate}T12:00:00`) : youngestBirth;

  const onBirthChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') {
      setShowBirthPicker(false);
    }
    if (event.type === 'set' && selected) {
      setBirthDate(toIsoDate(selected));
    }
  };

  const save = useMutation({
    mutationFn: (acknowledge: boolean) => {
      return updateMe({
        displayName: displayName.trim(),
        timezone,
        birthDate,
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
      <View style={styles.field}>
        <Text style={styles.label}>Zona horaria</Text>
        <Pressable style={styles.input} onPress={() => setShowTimezonePicker(true)}>
          <Text style={styles.valueText}>{timezone}</Text>
        </Pressable>
      </View>
      <TimezonePicker
        visible={showTimezonePicker}
        selected={timezone}
        onSelect={setTimezone}
        onClose={() => setShowTimezonePicker(false)}
      />

      <View style={styles.field}>
        <Text style={styles.label}>
          Fecha de nacimiento{props.profile.age !== null ? ` · ${props.profile.age} años` : ''}
        </Text>
        <View style={styles.row}>
          <Pressable style={[styles.input, styles.flex]} onPress={() => setShowBirthPicker(true)}>
            <Text style={birthDate ? styles.valueText : styles.placeholderText}>
              {birthDate || 'Seleccionar fecha'}
            </Text>
          </Pressable>
          {birthDate ? (
            <Pressable style={styles.secondary} onPress={() => setBirthDate('')}>
              <Text style={styles.secondaryText}>Quitar</Text>
            </Pressable>
          ) : null}
        </View>
        {showBirthPicker ? (
          <View>
            <DateTimePicker
              value={birthValue}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              maximumDate={youngestBirth}
              minimumDate={oldestBirth}
              onChange={onBirthChange}
            />
            {Platform.OS === 'ios' ? (
              <Pressable style={styles.secondary} onPress={() => setShowBirthPicker(false)}>
                <Text style={styles.secondaryText}>Listo</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>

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
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 10,
    fontSize: 16,
    justifyContent: 'center',
  },
  valueText: { fontSize: 16, color: '#111827' },
  placeholderText: { fontSize: 16, color: '#9ca3af' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flex: { flex: 1 },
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
