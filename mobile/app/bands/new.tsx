import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { createBand } from '@/features/bands/bandsApi';
import { createBandSchema, type CreateBandForm } from '@/features/bands/schemas';
import { deviceTimezone } from '@/lib/timezone';

export default function NewBandScreen() {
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
    <View style={styles.container}>
      <Controller
        control={form.control}
        name="name"
        render={({ field, fieldState }) => (
          <View style={styles.field}>
            <Text style={styles.label}>Nombre del grupo</Text>
            <TextInput
              style={styles.input}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              maxLength={80}
            />
            {fieldState.error ? <Text style={styles.error}>{fieldState.error.message}</Text> : null}
          </View>
        )}
      />

      {mutation.isError ? (
        <Text style={styles.error}>{getApiErrorMessage(mutation.error)}</Text>
      ) : null}

      <Pressable
        style={styles.button}
        onPress={() => void onSubmit()}
        disabled={mutation.isPending}
      >
        {mutation.isPending ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Crear</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 12, backgroundColor: '#ffffff' },
  field: { gap: 4 },
  label: { fontSize: 14, color: '#374151' },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 12, fontSize: 16 },
  error: { color: '#b91c1c', fontSize: 13 },
  button: {
    backgroundColor: '#111827',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
});
