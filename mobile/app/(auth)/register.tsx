import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Link, type Href } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { useSession } from '@/features/auth/SessionProvider';
import { registerSchema, type RegisterForm } from '@/features/auth/schemas';
import { deviceTimezone } from '@/lib/timezone';
import { fontSize, space, type ThemeColors } from '@/theme/tokens';

export default function RegisterScreen() {
  const styles = useThemedStyles(makeStyles);
  const { signUp } = useSession();
  const form = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { displayName: '', email: '', password: '' },
  });

  const mutation = useMutation({
    mutationFn: (values: RegisterForm) => signUp({ ...values, timezone: deviceTimezone() }),
  });

  const onSubmit = form.handleSubmit((values) => mutation.mutate(values));

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.intro}>
        <Text style={styles.title}>Crea tu cuenta</Text>
        <Text style={styles.subtitle}>Tu zona horaria se detecta automáticamente.</Text>
      </View>

      <Controller
        control={form.control}
        name="displayName"
        render={({ field, fieldState }) => (
          <TextField
            label="Nombre"
            helper="Así te verán los demás miembros de tus grupos."
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={form.control}
        name="email"
        render={({ field, fieldState }) => (
          <TextField
            label="Email"
            autoCapitalize="none"
            keyboardType="email-address"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={form.control}
        name="password"
        render={({ field, fieldState }) => (
          <TextField
            label="Contraseña"
            helper="Mínimo 8 caracteres."
            secure
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
          />
        )}
      />

      {mutation.isError ? (
        <Text style={styles.error} accessibilityRole="alert">
          {getApiErrorMessage(mutation.error)}
        </Text>
      ) : null}

      <Button label="Crear cuenta" onPress={() => void onSubmit()} loading={mutation.isPending} />

      <Link href={'/(auth)/login' as Href} style={styles.link}>
        ¿Ya tienes cuenta? Inicia sesión
      </Link>
    </ScrollView>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    container: { flexGrow: 1, padding: space.xxl, gap: space.lg, backgroundColor: c.background },
    intro: { gap: space.xs, marginBottom: space.sm },
    title: { fontSize: fontSize.title, fontWeight: '700', color: c.textPrimary },
    subtitle: { fontSize: fontSize.bodySmall, color: c.textSecondary },
    error: { fontSize: fontSize.caption, color: c.danger },
    link: {
      color: c.textSecondary,
      fontSize: fontSize.bodySmall,
      textAlign: 'center',
      paddingVertical: space.sm,
    },
  });
}
