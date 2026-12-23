import { Ionicons } from '@expo/vector-icons';
import { Link, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fontSize, hitSize, radius, space, type ThemeColors } from '@/theme/tokens';
import { useThemedStyles } from './useThemedStyles';

/** Tarjeta grande de navegación: icono de color a la izquierda y el nombre de la sección. */
export function NavCard({
  href,
  label,
  icon,
  accent,
}: {
  href: Href;
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  accent: string;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="button" accessibilityLabel={label} style={styles.card}>
        <View style={[styles.iconBox, { backgroundColor: accent }]}>
          <Ionicons name={icon} size={28} color={styles.icon.color} />
        </View>
        <Text style={styles.label}>{label}</Text>
        <Ionicons name="chevron-forward" size={20} color={styles.chevron.color} />
      </Pressable>
    </Link>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    card: {
      minHeight: Math.max(hitSize, 96),
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.lg,
      padding: space.lg,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
    },
    iconBox: {
      width: 56,
      height: 56,
      borderRadius: radius.control,
      alignItems: 'center',
      justifyContent: 'center',
    },
    label: { flex: 1, fontSize: fontSize.subtitle, fontWeight: '700', color: c.textPrimary },
    chevron: { color: c.textSecondary },
    icon: { color: c.onGroup },
  });
}
