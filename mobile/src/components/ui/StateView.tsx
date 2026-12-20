import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { fontSize, space, type ThemeColors } from '@/theme/tokens';
import { useThemedStyles } from './useThemedStyles';

export function LoadingState() {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.center} accessibilityLabel="Cargando">
      <ActivityIndicator />
    </View>
  );
}

export function EmptyState({ message }: { message: string }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.center}>
      <Text style={styles.emptyText}>{message}</Text>
    </View>
  );
}

export function ErrorState({ message }: { message: string }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.errorBox} accessibilityRole="alert">
      <Text style={styles.errorText}>{message}</Text>
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    center: { paddingVertical: space.section, alignItems: 'center' },
    emptyText: { fontSize: fontSize.bodySmall, color: c.textSecondary, textAlign: 'center' },
    errorBox: {
      backgroundColor: c.dangerSurface,
      borderRadius: 8,
      padding: space.md,
    },
    errorText: { fontSize: fontSize.caption, color: c.danger },
  });
}
