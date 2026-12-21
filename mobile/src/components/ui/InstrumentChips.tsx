import { Pressable, StyleSheet, Text, View } from 'react-native';
import { hitSize, radius, space, fontSize, type ThemeColors } from '@/theme/tokens';
import { useThemedStyles } from './useThemedStyles';
import type { Instrument } from '@/lib/instruments';

/** Selección múltiple de instrumentos en chips. Cada chip ocupa al menos 44 px. */
export function InstrumentChips({
  options,
  selected,
  onChange,
  disabled = false,
}: {
  options: readonly { code: Instrument; label: string }[];
  selected: Instrument[];
  onChange: (next: Instrument[]) => void;
  disabled?: boolean;
}) {
  const styles = useThemedStyles(makeStyles);
  const toggle = (code: Instrument) => {
    onChange(selected.includes(code) ? selected.filter((c) => c !== code) : [...selected, code]);
  };
  return (
    <View style={styles.wrap}>
      {options.map((option) => {
        const active = selected.includes(option.code);
        return (
          <Pressable
            key={option.code}
            accessibilityRole="checkbox"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: active, disabled }}
            disabled={disabled}
            onPress={() => toggle(option.code)}
            style={({ pressed }) => [
              styles.chip,
              active && styles.chipActive,
              pressed && styles.pressed,
              disabled && styles.disabled,
            ]}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
    chip: {
      minHeight: hitSize,
      paddingHorizontal: space.lg,
      justifyContent: 'center',
      borderRadius: radius.control,
      borderWidth: 1,
      borderColor: c.borderStrong,
      backgroundColor: c.surface,
    },
    chipActive: { backgroundColor: c.primary, borderColor: c.primary },
    chipText: { fontSize: fontSize.label, color: c.textPrimary, fontWeight: '500' },
    chipTextActive: { color: c.onPrimary },
    pressed: { opacity: 0.85 },
    disabled: { opacity: 0.5 },
  });
}
