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
import { loginSchema, type LoginForm } from '@/features/auth/schemas';
import { fontSize, space, type ThemeColors } from '@/theme/tokens';

export default function LoginScreen() {
  const styles = useThemedStyles(makeStyles);
  const { signIn } = useSession();
  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const mutation = useMutation({
    mutationFn: (values: LoginForm) => signIn(values.email, values.password),
  });

  const onSubmit = form.handleSubmit((values) => mutation.mutate(values));

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.intro}>
        <Text style={styles.title}>Bienvenido</Text>
        <Text style={styles.subtitle}>Entra para ver tus grupos y ensayos.</Text>
      </View>

      <Controller
        control={form.control}
        name="email"
        render={({ field, fieldState }) => (
          <TextField
            label="Email"
            autoCapitalize="none"
            autoComplete="email"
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
            secure
            autoComplete="password"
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

      <Button label="Entrar" onPress={() => void onSubmit()} loading={mutation.isPending} />

      <Link href={'/(auth)/register' as Href} style={styles.link}>
        ¿No tienes cuenta? Regístrate
      </Link>

      <Link href={'/(auth)/forgot-password' as Href} style={styles.link}>
        ¿Has olvidado la contraseña?
      </Link>

      <Text style={styles.beta}>
        Versión de prueba: los grupos, ensayos y fotos pueden verlos los miembros de tus grupos.
      </Text>
    </ScrollView>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    container: { flexGrow: 1, padding: space.xxl, gap: space.lg, backgroundColor: c.background },
    intro: { gap: space.xs, marginBottom: space.sm },
    title: { fontSize: fontSize.display, fontWeight: '700', color: c.textPrimary },
    subtitle: { fontSize: fontSize.bodySmall, color: c.textSecondary },
    error: { fontSize: fontSize.caption, color: c.danger },
    beta: {
      fontSize: fontSize.caption,
      color: c.textSecondary,
      textAlign: 'center',
      marginTop: space.lg,
    },
    link: {
      color: c.textSecondary,
      fontSize: fontSize.bodySmall,
      textAlign: 'center',
      paddingVertical: space.sm,
    },
  });
}
