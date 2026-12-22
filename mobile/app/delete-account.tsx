import { useMutation } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { deleteAccount } from '@/features/auth/authApi';
import { useSession } from '@/features/auth/SessionProvider';
import { fontSize, space, type ThemeColors } from '@/theme/tokens';

export default function DeleteAccountScreen() {
  const styles = useThemedStyles(makeStyles);
  const { signOut } = useSession();
  const [password, setPassword] = useState('');

  const mutation = useMutation({
    mutationFn: () => deleteAccount(password),
    onSuccess: () => void signOut(),
  });

  const confirm = () => {
    Alert.alert(
      '¿Eliminar tu cuenta?',
      'Saldrás de todos tus grupos y se borrarán tus amigos y tu foto. Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: () => mutation.mutate() },
      ],
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'Eliminar cuenta' }} />
      <Text style={styles.text}>
        Para eliminar tu cuenta confirma tu contraseña. Si eres propietario de algún grupo, primero
        debes transferir su propiedad.
      </Text>
      <TextField
        label="Contraseña actual"
        secure
        autoComplete="current-password"
        value={password}
        onChangeText={setPassword}
      />
      {mutation.isError ? (
        <Text style={styles.error} accessibilityRole="alert">
          {getApiErrorMessage(mutation.error)}
        </Text>
      ) : null}
      <Button
        label="Eliminar mi cuenta"
        variant="danger"
        onPress={confirm}
        loading={mutation.isPending}
        disabled={password.length === 0}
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
