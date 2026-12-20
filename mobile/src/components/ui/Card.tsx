import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { radius, space, type ThemeColors } from '@/theme/tokens';
import { useThemedStyles } from './useThemedStyles';
import type { ReactNode } from 'react';

/** Superficie discreta: borde fino, radio 12 px, sin sombras. Úsala solo para agrupar contenido relacionado. */
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const styles = useThemedStyles(makeStyles);
  return <View style={[styles.card, style]}>{children}</View>;
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    card: {
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: radius.card,
      padding: space.lg,
      gap: space.xs,
    },
  });
}
