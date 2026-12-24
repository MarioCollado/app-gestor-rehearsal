import { zodResolver } from '@hookform/resolvers/zod';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TextField } from '@/components/ui/TextField';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { useTheme } from '@/theme/ThemeProvider';
import { createBand } from '@/features/bands/bandsApi';
import { GroupColorPicker } from '@/components/ui/GroupColorPicker';
import { createBandSchema, type CreateBandForm } from '@/features/bands/schemas';
import { listFriends } from '@/features/friends/friendsApi';
import { deviceTimezone } from '@/lib/timezone';
import { fontSize, space, type GroupColorKey, type ThemeColors } from '@/theme/tokens';

export default function NewBandScreen() {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const friends = useQuery({ queryKey: ['friends'], queryFn: listFriends });
  const [selected, setSelected] = useState<string[]>([]);
  const [colorKey, setColorKey] = useState<GroupColorKey>('LILA');
  const form = useForm<CreateBandForm>({
    resolver: zodResolver(createBandSchema),
    defaultValues: { name: '' },
  });

  const mutation = useMutation({
    mutationFn: (values: CreateBandForm) =>
      createBand({ name: values.name, timezone: deviceTimezone(), friendIds: selected, colorKey }),
    onSuccess: async (band) => {
      await queryClient.invalidateQueries({ queryKey: ['bands'] });
      router.replace(`/bands/${band.id}` as Href);
    },
  });

  const onSubmit = form.handleSubmit((values) => mutation.mutate(values));
  const toggle = (userId: string) =>
    setSelected((current) =>
      current.includes(userId) ? current.filter((id) => id !== userId) : [...current, userId],
    );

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

      {(friends.data?.length ?? 0) > 0 ? (
        <View style={styles.section}>
          <Text style={styles.label}>Color del grupo</Text>
          <GroupColorPicker value={colorKey} onChange={setColorKey} />
          <Text style={styles.label}>Invitar amigos al grupo</Text>
          {friends.data?.map((friend) => {
            const isSelected = selected.includes(friend.userId);
            return (
              <Pressable
                key={friend.userId}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isSelected }}
                accessibilityLabel={friend.displayName}
                onPress={() => toggle(friend.userId)}
              >
                <Card style={[styles.friendRow, isSelected && styles.friendRowSelected]}>
                  <Avatar
                    userId={friend.userId}
                    displayName={friend.displayName}
                    avatarUpdatedAt={friend.avatarUpdatedAt}
                    size={40}
                    zoomable={false}
                  />
                  <Text style={styles.friendName}>{friend.displayName}</Text>
                  <Ionicons
                    name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                    size={24}
                    color={isSelected ? colors.success : styles.hint.color}
                  />
                </Card>
              </Pressable>
            );
          })}
        </View>
      ) : null}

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
    section: { gap: space.sm },
    label: { fontSize: fontSize.label, color: c.textSecondary },
    friendRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md },
    friendRowSelected: { borderColor: c.success, borderWidth: 2 },
    friendName: { flex: 1, fontSize: fontSize.body, fontWeight: '600', color: c.textPrimary },
    hint: { color: c.textSecondary },
    error: { fontSize: fontSize.caption, color: c.danger },
  });
}
