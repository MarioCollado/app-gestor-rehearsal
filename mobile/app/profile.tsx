import { AvailabilityEditor } from '@/features/availability/AvailabilityEditor';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { ErrorState, LoadingState } from '@/components/ui/StateView';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { fontSize, hitSize, radius, space, type ThemeColors } from '@/theme/tokens';
import { getApiErrorMessage } from '@/api/errors';
import { getMe, updateMe, updateMyInstruments, uploadAvatar } from '@/features/auth/authApi';
import { InstrumentChips } from '@/components/ui/InstrumentChips';
import { Button } from '@/components/ui/Button';
import { INSTRUMENTS, type Instrument } from '@/lib/instruments';
import { TimezonePicker } from '@/features/auth/TimezonePicker';
import { useTheme, type ThemePreference } from '@/theme/ThemeProvider';
import { formatIsoDateDMY, toIsoDate } from '@/lib/dates';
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
  const styles = useThemedStyles(makeStyles);
  const { preference, setPreference } = useTheme();
  return (
    <View style={styles.field}>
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
  const styles = useThemedStyles(makeStyles);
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
      // Reduce a 512 px JPEG: evita el límite de 2 MB y formatos que el servidor no admite (HEIC, WebP).
      const resized = await ImageManipulator.manipulateAsync(
        result.assets[0].uri,
        [{ resize: { width: 512, height: 512 } }],
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG },
      );
      return uploadAvatar(resized.uri);
    },
    onSuccess: (updated) => {
      if (updated) {
        void queryClient.invalidateQueries({ queryKey: ['users', 'me'] });
      }
    },
    onError: (error) => Alert.alert('No se pudo subir la foto', getApiErrorMessage(error)),
  });

  if (profile.isPending) {
    return <LoadingState />;
  }
  if (profile.isError) {
    return <ErrorState message={getApiErrorMessage(profile.error)} />;
  }

  // El formulario se monta con los datos ya cargados; al cambiar el perfil se remonta con los nuevos valores.
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Card>
        <Text style={styles.sectionTitle}>Avatar</Text>
        <AvatarSection
          profile={profile.data}
          uploading={avatar.isPending}
          onPick={() => avatar.mutate()}
        />
      </Card>
      <Card>
        <Text style={styles.sectionTitle}>Apariencia</Text>
        <AppearanceSection />
      </Card>
      <Card>
        <InstrumentsSection
          key={profile.data.instruments.join(',')}
          selected={profile.data.instruments}
        />
      </Card>
      <Card>
        <Text style={styles.sectionTitle}>Mi disponibilidad</Text>
        <AvailabilityEditor />
      </Card>
      <Card>
        <Text style={styles.sectionTitle}>Datos</Text>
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
      </Card>
    </ScrollView>
  );
}

function AvatarSection(props: { profile: UserProfile; uploading: boolean; onPick: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const hasAvatar = props.profile.avatarUpdatedAt !== null;
  return (
    <View style={styles.avatarRow}>
      <Avatar
        userId={props.profile.id}
        displayName={props.profile.displayName}
        avatarUpdatedAt={props.profile.avatarUpdatedAt}
        size={96}
      />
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
  const styles = useThemedStyles(makeStyles);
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
              {birthDate ? formatIsoDateDMY(birthDate) : 'Seleccionar fecha'}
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
          <ActivityIndicator color={styles.buttonText.color} />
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
  const styles = useThemedStyles(makeStyles);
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

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    container: { flexGrow: 1, padding: space.lg, gap: space.md, backgroundColor: c.background },
    avatarRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.lg,
      paddingVertical: space.sm,
    },
    avatar: { width: 88, height: 88, borderRadius: radius.panel },
    avatarEmpty: {
      backgroundColor: c.surfaceSecondary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarInitial: { fontSize: fontSize.display, fontWeight: '600', color: c.textPrimary },
    sectionTitle: {
      fontSize: fontSize.title,
      fontWeight: '600',
      color: c.textPrimary,
      marginBottom: space.sm,
    },
    form: { gap: space.lg },
    hint: { fontSize: fontSize.caption, color: c.textSecondary },
    field: { gap: space.xs },
    label: { fontSize: fontSize.label, color: c.textSecondary },
    input: {
      minHeight: hitSize,
      borderWidth: 1,
      borderColor: c.borderStrong,
      borderRadius: radius.control,
      padding: space.md,
      fontSize: fontSize.body,
      color: c.textPrimary,
      backgroundColor: c.surface,
      justifyContent: 'center',
    },
    valueText: { fontSize: fontSize.body, color: c.textPrimary },
    placeholderText: { fontSize: fontSize.body, color: c.textSecondary },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
    flex: { flex: 1 },
    segmented: { flexDirection: 'row', gap: space.sm },
    segment: {
      flex: 1,
      minHeight: hitSize,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: radius.control,
      padding: space.sm,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surface,
    },
    segmentActive: { backgroundColor: c.primary, borderColor: c.primary },
    segmentText: { color: c.textPrimary, fontSize: fontSize.label },
    segmentTextActive: { color: c.onPrimary, fontWeight: '600' },
    secondary: {
      minHeight: hitSize,
      borderWidth: 1,
      borderColor: c.borderStrong,
      borderRadius: radius.control,
      paddingHorizontal: space.lg,
      justifyContent: 'center',
    },
    secondaryText: { color: c.textPrimary, fontSize: fontSize.bodySmall, fontWeight: '600' },
    button: {
      minHeight: hitSize,
      backgroundColor: c.primary,
      borderRadius: radius.control,
      padding: space.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    buttonText: { color: c.onPrimary, fontSize: fontSize.body, fontWeight: '600' },
  });
}

function InstrumentsSection({ selected }: { selected: Instrument[] }) {
  const styles = useThemedStyles(makeStyles);
  const queryClient = useQueryClient();
  const [value, setValue] = useState<Instrument[]>(selected);
  const dirty = value.length !== selected.length || value.some((code) => !selected.includes(code));

  const save = useMutation({
    mutationFn: () => updateMyInstruments(value),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users', 'me'] }),
    onError: (error) =>
      Alert.alert('No se pudieron guardar los instrumentos', getApiErrorMessage(error)),
  });

  return (
    <View style={styles.form}>
      <Text style={styles.sectionTitle}>Instrumentos</Text>
      <Text style={styles.hint}>Elige todos los que tocas. Se verán en tu perfil.</Text>
      <InstrumentChips options={INSTRUMENTS} selected={value} onChange={setValue} />
      <Button
        label="Guardar instrumentos"
        onPress={() => save.mutate()}
        disabled={!dirty}
        loading={save.isPending}
      />
    </View>
  );
}
