import { useMutation } from '@tanstack/react-query';
import { Stack, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { confirmPasswordReset } from '@/features/auth/authApi';
import { fontSize, space, type ThemeColors } from '@/theme/tokens';

export default function ResetPasswordScreen() {
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      confirmPasswordReset({ email: email.trim(), code: code.trim(), newPassword: password }),
    onSuccess: () => {
      Alert.alert('Contraseña actualizada', 'Ya puedes iniciar sesión con la nueva contraseña.');
      router.replace('/(auth)/login' as Href);
    },
  });

  const submit = () => {
    if (!/^\d{6}$/.test(code.trim())) {
      setLocalError('El código tiene 6 dígitos.');
      return;
    }
    if (password.length < 8) {
      setLocalError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    setLocalError(null);
    mutation.mutate();
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'Nueva contraseña' }} />
      <Text style={styles.text}>Escribe el código que te hemos enviado y tu nueva contraseña.</Text>
      <TextField
        label="Correo electrónico"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextField
        label="Código de 6 dígitos"
        keyboardType="number-pad"
        maxLength={6}
        value={code}
        onChangeText={setCode}
      />
      <TextField
        label="Nueva contraseña"
        secure
        autoComplete="new-password"
        helper="Mínimo 8 caracteres."
        value={password}
        onChangeText={setPassword}
      />
      {localError ? <Text style={styles.error}>{localError}</Text> : null}
      {mutation.isError ? (
        <Text style={styles.error} accessibilityRole="alert">
          {getApiErrorMessage(mutation.error)}
        </Text>
      ) : null}
      <Button label="Cambiar contraseña" onPress={submit} loading={mutation.isPending} />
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
