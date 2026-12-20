import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { createBand } from '@/features/bands/bandsApi';
import { createBandSchema, type CreateBandForm } from '@/features/bands/schemas';
import { deviceTimezone } from '@/lib/timezone';
import { fontSize, space, type ThemeColors } from '@/theme/tokens';

export default function NewBandScreen() {
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const queryClient = useQueryClient();
  const form = useForm<CreateBandForm>({
    resolver: zodResolver(createBandSchema),
    defaultValues: { name: '' },
  });

  const mutation = useMutation({
    mutationFn: (values: CreateBandForm) =>
      createBand({ name: values.name, timezone: deviceTimezone() }),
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
        name="name"
        render={({ field, fieldState }) => (
          <TextField
            label="Nombre del grupo"
            helper="Máximo 80 caracteres."
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            maxLength={80}
            error={fieldState.error?.message}
          />
        )}
      />

      {mutation.isError ? (
        <Text style={styles.error} accessibilityRole="alert">
          {getApiErrorMessage(mutation.error)}
        </Text>
      ) : null}

      <Button label="Crear" onPress={() => void onSubmit()} loading={mutation.isPending} />
    </ScrollView>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    container: { flexGrow: 1, padding: space.xxl, gap: space.lg, backgroundColor: c.background },
    error: { fontSize: fontSize.caption, color: c.danger },
  });
}
