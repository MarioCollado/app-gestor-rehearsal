import { useQueryClient } from '@tanstack/react-query';
import { Stack, useRouter, type Href } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { getApiErrorMessage } from '@/api/errors';
import { Button } from '@/components/ui/Button';
import { LoadingState } from '@/components/ui/StateView';
import { acceptInvitation } from '@/features/bands/bandsApi';
import { fontSize, radius, space, type ThemeColors } from '@/theme/tokens';
import { useThemedStyles } from '@/components/ui/useThemedStyles';

const CODE_PATTERN = /^[A-Za-z0-9]{16}$/;

/** Lee un QR de invitación y entra al grupo directamente. */
export default function ScanInvitationScreen() {
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const queryClient = useQueryClient();
  const [permission, requestPermission] = useCameraPermissions();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Evita que el mismo QR dispare varias peticiones mientras se procesa.
  const handled = useRef(false);

  if (!permission) return <LoadingState />;

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: 'Escanear QR' }} />
        <Text style={styles.text}>Necesitamos la cámara para leer el código QR del grupo.</Text>
        <Button label="Permitir cámara" onPress={() => void requestPermission()} />
      </View>
    );
  }

  const onScanned = async ({ data }: { data: string }) => {
    if (handled.current) return;
    const code = data.trim();
    if (!CODE_PATTERN.test(code)) {
      handled.current = true;
      setError('Este QR no es una invitación de grupo.');
      return;
    }
    handled.current = true;
    setBusy(true);
    try {
      const band = await acceptInvitation(code);
      await queryClient.invalidateQueries({ queryKey: ['bands'] });
      router.replace(`/bands/${band.id}` as Href);
    } catch (err) {
      setError(getApiErrorMessage(err));
      setBusy(false);
    }
  };

  const retry = () => {
    setError(null);
    handled.current = false;
  };

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: 'Escanear QR' }} />
      <CameraView
        style={styles.camera}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={busy ? undefined : onScanned}
      />
      <View style={styles.footer}>
        <Text style={styles.text}>
          {busy ? 'Uniéndote al grupo…' : 'Apunta la cámara al código QR del grupo.'}
        </Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {error ? <Button label="Escanear de nuevo" variant="secondary" onPress={retry} /> : null}
      </View>
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    camera: { flex: 1, borderRadius: radius.panel, margin: space.lg, overflow: 'hidden' },
    center: {
      flex: 1,
      padding: space.xxl,
      gap: space.lg,
      justifyContent: 'center',
      backgroundColor: c.background,
    },
    footer: { padding: space.lg, gap: space.md, backgroundColor: c.background },
    text: { fontSize: fontSize.body, color: c.textPrimary, textAlign: 'center' },
    error: { fontSize: fontSize.caption, color: c.danger, textAlign: 'center' },
  });
}
