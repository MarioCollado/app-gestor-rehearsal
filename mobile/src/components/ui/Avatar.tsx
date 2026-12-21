import { useState } from 'react';
import { Image } from 'expo-image';
import { Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { API_BASE_URL, getAccessToken } from '@/api/client';
import { space, type ThemeColors } from '@/theme/tokens';
import { useThemedStyles } from './useThemedStyles';

/**
 * Foto de perfil circular. Sin foto (o si falla la carga) muestra la inicial del nombre.
 * Con foto, al pulsarla se amplía en un popup.
 */
export function Avatar({
  userId,
  displayName,
  avatarUpdatedAt,
  size = 40,
  zoomable = true,
}: {
  userId: string;
  displayName: string;
  avatarUpdatedAt: string | null;
  size?: number;
  zoomable?: boolean;
}) {
  const styles = useThemedStyles(makeStyles);
  const { width } = useWindowDimensions();
  const [failed, setFailed] = useState(false);
  const [zoomed, setZoomed] = useState(false);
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
  const source = {
    uri: `${API_BASE_URL}/users/${userId}/avatar?v=${encodeURIComponent(avatarUpdatedAt)}`,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  };
  const image = (
    <Image
      accessibilityLabel={`Foto de ${displayName}`}
      source={source}
      style={[styles.image, dimensions]}
      contentFit="cover"
      cachePolicy="memory-disk"
      onError={() => setFailed(true)}
    />
  );

  if (!zoomable) return image;

  const big = Math.min(width - space.xl * 2, 340);
  return (
    <>
      <Pressable
        accessibilityRole="imagebutton"
        accessibilityLabel={`Ampliar foto de ${displayName}`}
        onPress={() => setZoomed(true)}
      >
        {image}
      </Pressable>
      <Modal
        visible={zoomed}
        transparent
        animationType="fade"
        onRequestClose={() => setZoomed(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setZoomed(false)}
          accessibilityLabel="Cerrar"
        >
          <Image
            source={source}
            style={[styles.image, { width: big, height: big, borderRadius: big / 2 }]}
            contentFit="cover"
          />
          <Text style={styles.caption}>{displayName}</Text>
        </Pressable>
      </Modal>
    </>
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
    backdrop: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: space.md,
      backgroundColor: 'rgba(0,0,0,0.8)',
    },
    caption: { color: '#ffffff', fontSize: 18, fontWeight: '600' },
  });
}
