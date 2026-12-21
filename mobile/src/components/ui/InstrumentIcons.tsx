import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { instrumentLabel, type Instrument } from '@/lib/instruments';
import { radius, space, type ThemeColors } from '@/theme/tokens';
import { useThemedStyles } from './useThemedStyles';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

const ICON: Record<Instrument, IconName> = {
  VOICE: 'microphone',
  GUITAR_ELECTRIC: 'guitar-electric',
  GUITAR_ACOUSTIC: 'guitar-acoustic',
  BASS: 'music-note',
  DRUMS: 'music-note',
  KEYBOARD: 'piano',
  PIANO: 'piano',
  SYNTH: 'piano',
  VIOLIN: 'violin',
  CELLO: 'music-note',
  SAXOPHONE: 'saxophone',
  TRUMPET: 'trumpet',
  FLUTE: 'music-note',
  PERCUSSION: 'music-note',
  OTHER: 'music-note',
};

/** Instrumentos como iconos en fila. Cada icono lleva su nombre para lectores de pantalla. */
export function InstrumentIcons({
  instruments,
  size = 22,
}: {
  instruments: Instrument[];
  size?: number;
}) {
  const styles = useThemedStyles(makeStyles);
  if (instruments.length === 0) return null;
  return (
    <View style={styles.row} accessibilityLabel={instruments.map(instrumentLabel).join(', ')}>
      {instruments.map((code) => (
        <View key={code} style={styles.bubble}>
          <MaterialCommunityIcons name={ICON[code]} size={size} color={styles.icon.color} />
        </View>
      ))}
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm },
    bubble: {
      width: 44,
      height: 44,
      borderRadius: radius.control,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surfaceSecondary,
      borderWidth: 1,
      borderColor: c.border,
    },
    icon: { color: c.textPrimary },
  });
}
