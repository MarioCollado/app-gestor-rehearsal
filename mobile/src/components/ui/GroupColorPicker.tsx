import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GROUP_COLOR_KEYS, groupPalette, type GroupColorKey } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

interface Props {
  value: string;
  onChange: (key: GroupColorKey) => void;
  disabled?: boolean;
}

/** Selector de color compartido del grupo: un círculo por color de la paleta. */
export function GroupColorPicker({ value, onChange, disabled = false }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {GROUP_COLOR_KEYS.map((key) => {
        const selected = value === key;
        return (
          <Pressable
            key={key}
            accessibilityRole="radio"
            accessibilityLabel={`Color ${key.toLowerCase()}`}
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(key)}
            style={({ pressed }) => [
              styles.swatch,
              { backgroundColor: groupPalette[key], borderColor: colors.border },
              selected && { borderColor: colors.textPrimary, borderWidth: 3 },
              pressed && !disabled && styles.pressed,
              disabled && styles.disabled,
            ]}
          >
            {selected ? <Text style={[styles.check, { color: colors.onGroup }]}>✓</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  swatch: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  check: { fontSize: 18, fontWeight: '700' },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.5 },
});
