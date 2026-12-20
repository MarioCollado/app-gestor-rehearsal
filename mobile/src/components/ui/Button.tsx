import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { fontSize, hitSize, radius, space, type ThemeColors } from '@/theme/tokens';
import { useThemedStyles } from './useThemedStyles';

export type ButtonVariant = 'primary' | 'secondary' | 'text' | 'danger';

interface Props {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Botón con cuatro variantes. Área táctil mínima de 44 px. Muestra indicador mientras carga. */
export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const isDisabled = disabled || loading;
  const variantStyle =
    variant === 'primary'
      ? styles.primary
      : variant === 'secondary'
        ? styles.secondary
        : variant === 'danger'
          ? styles.danger
          : styles.text;
  const labelStyle =
    variant === 'primary'
      ? styles.labelPrimary
      : variant === 'danger'
        ? styles.labelDanger
        : variant === 'secondary'
          ? styles.labelSecondary
          : styles.labelText;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        variantStyle,
        pressed && !isDisabled && styles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'primary' ? styles.labelPrimary.color : styles.labelSecondary.color}
        />
      ) : (
        <Text style={[styles.label, labelStyle]}>{label}</Text>
      )}
    </Pressable>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    base: {
      minHeight: hitSize,
      borderRadius: radius.control,
      paddingHorizontal: space.lg,
      paddingVertical: space.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primary: { backgroundColor: c.primary },
    secondary: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.borderStrong },
    text: { backgroundColor: 'transparent', minHeight: hitSize },
    danger: { backgroundColor: c.dangerSurface, borderWidth: 1, borderColor: c.danger },
    pressed: { opacity: 0.85 },
    disabled: { opacity: 0.5 },
    label: { fontSize: fontSize.body, fontWeight: '600' },
    labelPrimary: { color: c.onPrimary },
    labelSecondary: { color: c.textPrimary },
    labelText: { color: c.textPrimary },
    labelDanger: { color: c.danger },
  });
}
