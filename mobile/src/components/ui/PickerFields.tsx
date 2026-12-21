import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatIsoDateDMY, minutesToHhmm, toIsoDate } from '@/lib/dates';
import { fontSize, hitSize, radius, space, type ThemeColors } from '@/theme/tokens';
import { useThemedStyles } from './useThemedStyles';

function hhmmToDate(hhmm: string): Date {
  const [hours, minutes] = hhmm.split(':').map(Number);
  const date = new Date();
  date.setHours(hours || 0, minutes || 0, 0, 0);
  return date;
}

function FieldShell({
  label,
  display,
  placeholder,
  icon,
  onPress,
  children,
}: {
  label: string;
  display: string;
  placeholder: string;
  icon: 'time-outline' | 'calendar-outline';
  onPress: () => void;
  children?: React.ReactNode;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${display || 'sin elegir'}. Cambiar`}
        style={styles.field}
        onPress={onPress}
      >
        <Text style={display ? styles.value : styles.placeholder}>{display || placeholder}</Text>
        <Ionicons name={icon} size={20} color={styles.icon.color} />
      </Pressable>
      {children}
    </View>
  );
}

/** Hora en intervalos de 15 minutos, con el reloj del sistema (como una app de alarmas). */
export function TimeField({
  label,
  value,
  onChange,
  placeholder = 'Elegir hora',
}: {
  label: string;
  value: string;
  onChange: (hhmm: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);

  const onPick = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setOpen(false);
    if (event.type === 'set' && selected) {
      const raw = selected.getHours() * 60 + selected.getMinutes();
      const rounded = Math.min(Math.round(raw / 15) * 15, 1425);
      onChange(minutesToHhmm(rounded));
    }
  };

  return (
    <FieldShell
      label={label}
      display={value}
      placeholder={placeholder}
      icon="time-outline"
      onPress={() => setOpen(true)}
    >
      {open ? (
        <DateTimePicker
          value={hhmmToDate(value || '19:00')}
          mode="time"
          is24Hour
          minuteInterval={15}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={onPick}
        />
      ) : null}
    </FieldShell>
  );
}

/** Fecha que se muestra como DD/MM/YYYY y se guarda como YYYY-MM-DD. */
export function DateField({
  label,
  value,
  onChange,
  minimumDate,
}: {
  label: string;
  value: string;
  onChange: (isoDate: string) => void;
  minimumDate?: Date;
}) {
  const [open, setOpen] = useState(false);

  const onPick = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setOpen(false);
    if (event.type === 'set' && selected) {
      onChange(toIsoDate(selected));
    }
  };

  return (
    <FieldShell
      label={label}
      display={value ? formatIsoDateDMY(value) : ''}
      placeholder="Elegir fecha"
      icon="calendar-outline"
      onPress={() => setOpen(true)}
    >
      {open ? (
        <DateTimePicker
          value={value ? new Date(`${value}T12:00:00`) : new Date()}
          mode="date"
          minimumDate={minimumDate}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={onPick}
        />
      ) : null}
    </FieldShell>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    wrap: { gap: space.xs },
    label: { fontSize: fontSize.caption, color: c.textSecondary },
    field: {
      minHeight: hitSize,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: space.md,
      borderRadius: radius.control,
      borderWidth: 1,
      borderColor: c.borderStrong,
      backgroundColor: c.surface,
    },
    value: { fontSize: fontSize.body, color: c.textPrimary, fontWeight: '500' },
    placeholder: { fontSize: fontSize.body, color: c.textSecondary },
    icon: { color: c.textSecondary },
  });
}
