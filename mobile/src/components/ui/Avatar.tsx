import { useState } from 'react';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { API_BASE_URL, getAccessToken } from '@/api/client';
import { type ThemeColors } from '@/theme/tokens';
import { useThemedStyles } from './useThemedStyles';

/** Foto de perfil circular. Sin foto (o si falla la carga) muestra la inicial del nombre. */
export function Avatar({
  userId,
  displayName,
  avatarUpdatedAt,
  size = 40,
}: {
  userId: string;
  displayName: string;
  avatarUpdatedAt: string | null;
  size?: number;
}) {
  const styles = useThemedStyles(makeStyles);
  const [failed, setFailed] = useState(false);
  const dimensions = { width: size, height: size, borderRadius: size / 2 };

  if (!avatarUpdatedAt || failed) {
    return (
      <View style={[styles.fallback, dimensions]} accessibilityLabel={displayName}>
        <Text style={[styles.initial, { fontSize: Math.round(size * 0.42) }]}>
          {displayName.charAt(0).toUpperCase()}
        </Text>
      </View>
    );
  }

  const token = getAccessToken();
  return (
    <Image
      accessibilityLabel={`Foto de ${displayName}`}
      source={{
        uri: `${API_BASE_URL}/users/${userId}/avatar?v=${encodeURIComponent(avatarUpdatedAt)}`,
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      }}
      style={[styles.image, dimensions]}
      contentFit="cover"
      cachePolicy="memory-disk"
      onError={() => setFailed(true)}
    />
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    fallback: {
      backgroundColor: c.surfaceSecondary,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: c.border,
    },
    initial: { color: c.textPrimary, fontWeight: '600' },
    image: { backgroundColor: c.surfaceSecondary },
  });
}
