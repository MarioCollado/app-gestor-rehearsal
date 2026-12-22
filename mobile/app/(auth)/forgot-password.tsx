import { useMutation } from '@tanstack/react-query';
import { Stack, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { requestPasswordReset } from '@/features/auth/authApi';
import { fontSize, space, type ThemeColors } from '@/theme/tokens';

export default function ForgotPasswordScreen() {
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const [email, setEmail] = useState('');
  const mutation = useMutation({
    mutationFn: () => requestPasswordReset(email.trim()),
    onSuccess: () =>
      router.push(`/(auth)/reset-password?email=${encodeURIComponent(email.trim())}` as Href),
  });

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'Recuperar contraseña' }} />
      <Text style={styles.text}>
        Te enviaremos un código de 6 dígitos a tu correo. Caduca en 15 minutos.
      </Text>
      <TextField
        label="Correo electrónico"
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        value={email}
        onChangeText={setEmail}
      />
      {mutation.isError ? (
        <Text style={styles.error} accessibilityRole="alert">
          {getApiErrorMessage(mutation.error)}
        </Text>
      ) : null}
      <Button
        label="Enviar código"
        onPress={() => mutation.mutate()}
        loading={mutation.isPending}
        disabled={email.trim().length === 0}
      />
    </ScrollView>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    container: { flexGrow: 1, padding: space.xxl, gap: space.lg, backgroundColor: c.background },
    text: { fontSize: fontSize.body, color: c.textSecondary },
    error: { fontSize: fontSize.caption, color: c.danger },
  });
}
