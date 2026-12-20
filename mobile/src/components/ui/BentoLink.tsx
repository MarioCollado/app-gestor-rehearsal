import { Link, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fontSize, hitSize, radius, space, type ThemeColors } from '@/theme/tokens';
import { useThemedStyles } from './useThemedStyles';

export function BentoLink({
  href,
  title,
  detail,
  initial,
  full = false,
}: {
  href: Href;
  title: string;
  detail: string;
  initial: string;
  full?: boolean;
}) {
  const styles = useThemedStyles(makeStyles);
  const [focused, setFocused] = useState(false);
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={({ pressed }) => [
          styles.card,
          full ? styles.full : styles.half,
          focused && styles.focused,
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.initialBox}>
          <Text style={styles.initial}>{initial}</Text>
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </Pressable>
    </Link>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    card: {
      minHeight: hitSize,
      padding: space.lg,
      gap: space.xs,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
    },
    half: { flexBasis: '46%', flexGrow: 1 },
    full: { flexBasis: '100%' },
    initialBox: {
      width: hitSize,
      height: hitSize,
      borderRadius: radius.control,
      backgroundColor: c.surfaceSecondary,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: space.sm,
    },
    initial: { color: c.textPrimary, fontSize: fontSize.subtitle, fontWeight: '600' },
    title: { color: c.textPrimary, fontSize: fontSize.body, fontWeight: '600' },
    detail: { color: c.textSecondary, fontSize: fontSize.caption, fontWeight: '400' },
    focused: { borderColor: c.textPrimary },
    pressed: { opacity: 0.85 },
  });
}
