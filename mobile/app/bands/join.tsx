import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { acceptInvitation } from '@/features/bands/bandsApi';
import { joinBandSchema, type JoinBandForm } from '@/features/bands/schemas';
import { fontSize, space, type ThemeColors } from '@/theme/tokens';

export default function JoinBandScreen() {
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const queryClient = useQueryClient();
  const form = useForm<JoinBandForm>({
    resolver: zodResolver(joinBandSchema),
    defaultValues: { code: '' },
  });

  const mutation = useMutation({
    mutationFn: (values: JoinBandForm) => acceptInvitation(values.code),
    onSuccess: async (band) => {
      await queryClient.invalidateQueries({ queryKey: ['bands'] });
      router.replace(`/bands/${band.id}` as Href);
    },
  });

  const onSubmit = form.handleSubmit((values) => mutation.mutate(values));

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Controller
        control={form.control}
        name="code"
        render={({ field, fieldState }) => (
          <TextField
            label="Código de invitación"
            helper="16 caracteres, sin espacios. Lo recibes del administrador del grupo."
            autoCapitalize="characters"
            autoCorrect={false}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            maxLength={16}
            error={fieldState.error?.message}
          />
        )}
      />

      {mutation.isError ? (
        <Text style={styles.error} accessibilityRole="alert">
          {getApiErrorMessage(mutation.error)}
        </Text>
      ) : null}

      <Button label="Unirme" onPress={() => void onSubmit()} loading={mutation.isPending} />
      <Button
        label="Escanear código QR"
        variant="secondary"
        onPress={() => router.push('/bands/scan' as Href)}
      />
    </ScrollView>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    container: { flexGrow: 1, padding: space.xxl, gap: space.lg, backgroundColor: c.background },
    error: { fontSize: fontSize.caption, color: c.danger },
  });
}
