import { Link, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { fontSize, hitSize, radius, space, type ThemeColors } from '@/theme/tokens';
import { useThemedStyles } from './useThemedStyles';

export function BentoLink({
  href,
  title,
  detail,
  full = false,
}: {
  href: Href;
  title: string;
  detail?: string;
  full?: boolean;
}) {
  const styles = useThemedStyles(makeStyles);
  const [focused, setFocused] = useState(false);
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={detail ? `${title}, ${detail}` : title}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={({ pressed }) => [
          styles.card,
          full ? styles.full : styles.half,
          focused && styles.focused,
          pressed && styles.pressed,
        ]}
      >
        <Text style={styles.title}>{title}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </Pressable>
    </Link>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    card: {
      minHeight: Math.max(hitSize, 88),
      padding: space.lg,
      gap: space.xs,
      justifyContent: 'space-between',
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
    },
    half: { flexBasis: '46%', flexGrow: 1 },
    full: { flexBasis: '100%' },
    title: { color: c.textPrimary, fontSize: fontSize.body, fontWeight: '600' },
    detail: { color: c.textSecondary, fontSize: fontSize.caption, fontWeight: '400' },
    focused: { borderColor: c.textPrimary },
    pressed: { opacity: 0.85 },
  });
}
