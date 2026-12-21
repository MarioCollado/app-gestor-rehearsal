import { StyleSheet, Text, View } from 'react-native';
import { instrumentLabel, type Instrument } from '@/lib/instruments';
import { fontSize, space, type ThemeColors } from '@/theme/tokens';
import { useThemedStyles } from './useThemedStyles';

/** Instrumentos como etiquetas de texto encapsuladas, en fila que salta de línea si hace falta. */
export function InstrumentTags({ instruments }: { instruments: Instrument[] }) {
  const styles = useThemedStyles(makeStyles);
  if (instruments.length === 0) return null;
  return (
    <View style={styles.row}>
      {instruments.map((code) => (
        <View key={code} style={styles.tag}>
          <Text style={styles.label}>{instrumentLabel(code)}</Text>
        </View>
      ))}
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm },
    tag: {
      paddingVertical: space.xs,
      paddingHorizontal: space.md,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surfaceSecondary,
    },
    label: { fontSize: fontSize.caption, fontWeight: '600', color: c.textPrimary },
  });
}
