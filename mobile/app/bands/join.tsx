import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { acceptInvitation } from '@/features/bands/bandsApi';
import { joinBandSchema, type JoinBandForm } from '@/features/bands/schemas';

export default function JoinBandScreen() {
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
    <View style={styles.container}>
      <Controller
        control={form.control}
        name="code"
        render={({ field, fieldState }) => (
          <View style={styles.field}>
            <Text style={styles.label}>Código de invitación</Text>
            <TextInput
              style={styles.input}
              autoCapitalize="characters"
              autoCorrect={false}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              maxLength={16}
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
          <Text style={styles.buttonText}>Unirme</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 12, backgroundColor: '#ffffff' },
  field: { gap: 4 },
  label: { fontSize: 14, color: '#374151' },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    letterSpacing: 2,
  },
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
