import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, type TextInputProps, View } from 'react-native';
import { fontSize, hitSize, radius, space, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useThemedStyles } from './useThemedStyles';

interface Props extends TextInputProps {
  label: string;
  error?: string;
  helper?: string;
  optional?: boolean;
  /** Muestra un botón Mostrar/Ocultar. Empieza oculto. */
  secure?: boolean;
}

/** Campo con etiqueta persistente, ayuda y error bajo el campo. */
export function TextField({
  label,
  error,
  helper,
  optional = false,
  secure = false,
  multiline,
  ...input
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useTheme();
  const [hidden, setHidden] = useState(secure);

  return (
    <View style={styles.field}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {optional ? <Text style={styles.optional}>Opcional</Text> : null}
      </View>
      <View style={styles.inputRow}>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.textDisabled}
          style={[styles.input, multiline && styles.multiline, secure && styles.inputWithToggle]}
          secureTextEntry={secure ? hidden : undefined}
          multiline={multiline}
          {...input}
        />
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              hidden ? `Mostrar ${label.toLowerCase()}` : `Ocultar ${label.toLowerCase()}`
            }
            onPress={() => setHidden((value) => !value)}
            style={styles.toggle}
          >
            <Text style={styles.toggleText}>{hidden ? 'Mostrar' : 'Ocultar'}</Text>
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : helper ? (
        <Text style={styles.helper}>{helper}</Text>
      ) : null}
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    field: { gap: space.xs },
    labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    label: { fontSize: fontSize.label, color: c.textSecondary, fontWeight: '600' },
    optional: { fontSize: fontSize.meta, color: c.textDisabled },
    inputRow: { flexDirection: 'row', alignItems: 'center' },
    input: {
      flex: 1,
      minHeight: hitSize,
      borderWidth: 1,
      borderColor: c.borderStrong,
      borderRadius: radius.control,
      paddingHorizontal: space.md,
      paddingVertical: space.sm,
      fontSize: fontSize.body,
      color: c.textPrimary,
      backgroundColor: c.surface,
    },
    inputWithToggle: { borderTopRightRadius: 0, borderBottomRightRadius: 0 },
    multiline: { minHeight: 96, textAlignVertical: 'top' },
    toggle: {
      minHeight: hitSize,
      minWidth: hitSize,
      paddingHorizontal: space.md,
      justifyContent: 'center',
      borderWidth: 1,
      borderLeftWidth: 0,
      borderColor: c.borderStrong,
      borderTopRightRadius: radius.control,
      borderBottomRightRadius: radius.control,
      backgroundColor: c.surfaceSecondary,
    },
    toggleText: { fontSize: fontSize.caption, color: c.textPrimary, fontWeight: '600' },
    helper: { fontSize: fontSize.meta, color: c.textSecondary },
    error: { fontSize: fontSize.caption, color: c.danger },
  });
}
