import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Stack, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import type { ThemeColors } from '@/theme/tokens';
import { getApiErrorMessage } from '@/api/errors';
import { Avatar } from '@/components/ui/Avatar';
import { useSession } from '@/features/auth/SessionProvider';
import {
  cancelRehearsal,
  getRehearsal,
  respondRehearsal,
} from '@/features/rehearsals/rehearsalsApi';
import { RehearsalEditForm } from '@/features/rehearsals/RehearsalEditForm';
import { formatTime, formatWeekdayDate } from '@/lib/dates';

const STATUS_LABEL = {
  PROPOSED: 'Propuesto',
  CONFIRMED: 'Confirmado',
  CANCELLED: 'Cancelado',
} as const;
const RESPONSE_LABEL = { PENDING: 'Pendiente', ACCEPTED: 'Acepta', DECLINED: 'No puede' } as const;

export default function RehearsalDetailScreen() {
  const styles = useThemedStyles(makeStyles);
  const { id, rid } = useLocalSearchParams<{ id: string; rid: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useSession();
  const [editing, setEditing] = useState(false);

  const rehearsal = useQuery({
    queryKey: ['rehearsals', id, rid],
    queryFn: () => getRehearsal(rid),
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['rehearsals', id] });

  const finishEditing = async () => {
    setEditing(false);
    await refresh();
  };

  const onConflict = async () => {
    Alert.alert(
      'Ensayo modificado',
      'Alguien ha cambiado el ensayo. Se han cargado los datos actuales.',
    );
    await finishEditing();
  };

  const respond = useMutation({
    mutationFn: (status: 'ACCEPTED' | 'DECLINED') => respondRehearsal(rid, status),
    onSuccess: refresh,
    onError: (error) => Alert.alert('No se pudo responder', getApiErrorMessage(error)),
  });

  const cancel = useMutation({
    mutationFn: () => cancelRehearsal(rid),
    onSuccess: async () => {
      await refresh();
      router.back();
    },
    onError: (error) => Alert.alert('No se pudo cancelar', getApiErrorMessage(error)),
  });

  if (rehearsal.isPending) {
    return <ActivityIndicator style={styles.center} />;
  }
  if (rehearsal.isError) {
    return <Text style={styles.error}>{getApiErrorMessage(rehearsal.error)}</Text>;
  }

  const data = rehearsal.data;
  const me = data.participants.find((p) => p.userId === user?.id && !p.removed);
  const canRespond = data.status === 'PROPOSED' && !data.expired && !!me;
  const day = formatWeekdayDate(data.startsAt);

  // Volver siempre funciona: si no hay historial (se llegó desde una notificación), vuelve al grupo.
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace(`/bands/${id}` as Href);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Stack.Screen
        options={{
          title: 'Ensayo',
          headerLeft: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Volver"
              onPress={goBack}
              hitSlop={12}
              style={{ paddingRight: 12 }}
            >
              <Ionicons name="chevron-back" size={26} color={styles.ink.color} />
            </Pressable>
          ),
        }}
      />
      <Text style={styles.title}>{day}</Text>
      <Text style={styles.meta}>
        {formatTime(data.startsAt)} – {formatTime(data.endsAt)} · {STATUS_LABEL[data.status]}
        {data.expired ? ' · caducado' : ''}
      </Text>
      {data.location ? <Text style={styles.text}>Lugar: {data.location}</Text> : null}
      {data.description ? <Text style={styles.text}>{data.description}</Text> : null}

      {editing ? (
        <RehearsalEditForm
          bandId={id}
          rehearsal={data}
          onSaved={() => void finishEditing()}
          onConflict={() => void onConflict()}
          onCancel={() => setEditing(false)}
        />
      ) : null}

      {data.canModify && !editing ? (
        <Pressable style={styles.edit} onPress={() => setEditing(true)}>
          <Text style={styles.buttonText}>Modificar ensayo</Text>
        </Pressable>
      ) : null}

      {canRespond ? (
        <View style={styles.actions}>
          <Pressable
            style={styles.accept}
            onPress={() => respond.mutate('ACCEPTED')}
            disabled={respond.isPending}
          >
            <Text style={styles.buttonText}>Acepto</Text>
          </Pressable>
          <Pressable
            style={styles.decline}
            onPress={() => respond.mutate('DECLINED')}
            disabled={respond.isPending}
          >
            <Text style={styles.buttonText}>No puedo</Text>
          </Pressable>
        </View>
      ) : null}

      <Text style={styles.section}>Participantes</Text>
      {data.participants.map((p) => (
        <View key={p.userId} style={styles.participant}>
          <View style={styles.personRow}>
            <Avatar
              userId={p.userId}
              displayName={p.displayName}
              avatarUpdatedAt={p.avatarUpdatedAt}
              size={36}
            />
            <Text style={styles.name}>
              {p.displayName}
              {p.removed ? ' (ha salido)' : ''}
            </Text>
          </View>
          <Text style={styles.meta}>{RESPONSE_LABEL[p.response]}</Text>
        </View>
      ))}

      {data.status !== 'CANCELLED' ? (
        <Pressable
          style={styles.cancel}
          onPress={() =>
            Alert.alert('Cancelar ensayo', '¿Seguro? Esta acción no se puede deshacer.', [
              { text: 'No', style: 'cancel' },
              { text: 'Sí, cancelar', style: 'destructive', onPress: () => cancel.mutate() },
            ])
          }
          disabled={cancel.isPending}
        >
          <Text style={styles.buttonText}>Cancelar ensayo</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    container: { padding: 20, gap: 8, backgroundColor: c.background },
    center: { flex: 1 },
    title: { fontSize: 20, fontWeight: '700', color: c.textPrimary, textTransform: 'capitalize' },
    meta: { fontSize: 13, color: c.textSecondary },
    text: { fontSize: 15, color: c.textSecondary },
    error: { color: c.danger, padding: 20 },
    section: { fontSize: 16, fontWeight: '600', marginTop: 16, color: c.textPrimary },
    actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
    accept: {
      flex: 1,
      backgroundColor: c.success,
      borderRadius: 8,
      padding: 14,
      alignItems: 'center',
    },
    decline: {
      flex: 1,
      backgroundColor: c.neutral,
      borderRadius: 8,
      padding: 14,
      alignItems: 'center',
    },
    cancel: {
      backgroundColor: c.danger,
      borderRadius: 8,
      padding: 14,
      alignItems: 'center',
      marginTop: 24,
    },
    edit: {
      backgroundColor: c.primary,
      borderRadius: 8,
      padding: 14,
      alignItems: 'center',
      marginTop: 8,
    },
    buttonText: { color: c.onPrimary, fontSize: 16, fontWeight: '600' },
    participant: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 8,
    },
    personRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 },
    name: { fontSize: 15, color: c.textPrimary },
    ink: { color: c.textPrimary },
  });
}
