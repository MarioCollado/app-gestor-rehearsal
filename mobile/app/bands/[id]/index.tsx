import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { getMe } from '@/features/auth/authApi';
import { MyBandInstruments } from '@/features/bands/MyBandInstruments';
import { instrumentLabel } from '@/lib/instruments';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { Avatar } from '@/components/ui/Avatar';
import { listRehearsals } from '@/features/rehearsals/rehearsalsApi';
import { formatTime } from '@/lib/dates';
import {
  changeMemberRole,
  createInvitation,
  getBand,
  leaveBand,
  listMembers,
  removeMember,
  transferOwnership,
} from '@/features/bands/bandsApi';
import type { BandMember, CreatedInvitation } from '@/features/bands/types';

export default function BandDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [invitation, setInvitation] = useState<CreatedInvitation | null>(null);

  const band = useQuery({ queryKey: ['bands', id], queryFn: () => getBand(id) });
  const members = useQuery({ queryKey: ['bands', id, 'members'], queryFn: () => listMembers(id) });
  const me = useQuery({ queryKey: ['users', 'me'], queryFn: getMe });
  const myMember = members.data?.find((member) => member.userId === me.data?.id);

  const today = new Date();
  const in30 = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 30);
  const toIso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const rehearsals = useQuery({
    queryKey: ['rehearsals', id],
    queryFn: () => listRehearsals(id, toIso(today), toIso(in30)),
  });

  const canInvite = band.data?.role === 'OWNER' || band.data?.role === 'ADMIN';
  const isOwner = band.data?.role === 'OWNER';

  const runManagement = async (action: () => Promise<void>) => {
    try {
      await action();
      await queryClient.invalidateQueries({ queryKey: ['bands', id] });
    } catch (error) {
      Alert.alert('No se pudo completar', getApiErrorMessage(error));
    }
  };

  const openMemberActions = (member: BandMember) => {
    if (member.role === 'OWNER') return;
    const actions: { text: string; style?: 'destructive' | 'cancel'; onPress?: () => void }[] = [];
    if (isOwner) {
      actions.push({
        text: member.role === 'ADMIN' ? 'Quitar rol de admin' : 'Hacer admin',
        onPress: () =>
          void runManagement(() =>
            changeMemberRole(id, member.userId, member.role === 'ADMIN' ? 'MEMBER' : 'ADMIN'),
          ),
      });
      actions.push({
        text: 'Transferir propiedad',
        onPress: () => void runManagement(() => transferOwnership(id, member.userId)),
      });
    }
    if (canInvite && member.role === 'MEMBER') {
      actions.push({
        text: 'Expulsar',
        style: 'destructive',
        onPress: () => void runManagement(() => removeMember(id, member.userId)),
      });
    }
    if (actions.length === 0) return;
    Alert.alert(member.displayName, undefined, [...actions, { text: 'Cancelar', style: 'cancel' }]);
  };

  const inviteMutation = useMutation({
    mutationFn: () => createInvitation(id),
    onSuccess: (created) => setInvitation(created),
  });

  const leaveMutation = useMutation({
    mutationFn: () => leaveBand(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['bands'] });
      router.replace('/bands' as Href);
    },
  });

  if (band.isPending) {
    return <ActivityIndicator style={styles.center} />;
  }

  if (band.isError) {
    return <Text style={styles.error}>{getApiErrorMessage(band.error)}</Text>;
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{band.data.name}</Text>
      <Text style={styles.meta}>Zona horaria: {band.data.timezone}</Text>
      <Pressable
        style={styles.secondaryButton}
        onPress={() => router.push(`/bands/${id}/calendar` as Href)}
      >
        <Text style={styles.secondaryButtonText}>Ver calendario</Text>
      </Pressable>
      <Pressable
        style={styles.secondaryButton}
        onPress={() => router.push(`/bands/${id}/propose` as Href)}
      >
        <Text style={styles.secondaryButtonText}>Proponer ensayo</Text>
      </Pressable>

      <Text style={styles.sectionTitle}>Próximos ensayos</Text>
      {rehearsals.isError ? (
        <Text style={styles.error}>{getApiErrorMessage(rehearsals.error)}</Text>
      ) : null}
      {rehearsals.data?.length === 0 ? (
        <Text style={styles.meta}>Todavía no hay ensayos en los próximos 30 días.</Text>
      ) : null}
      {rehearsals.data?.map((r) => (
        <Pressable
          key={r.id}
          style={styles.participant}
          onPress={() => router.push(`/bands/${id}/rehearsal/${r.id}` as Href)}
        >
          <Text style={styles.memberName}>
            {new Date(r.startsAt).toLocaleDateString('es-ES', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
            })}{' '}
            {formatTime(r.startsAt)}–{formatTime(r.endsAt)}
          </Text>
          <Text style={styles.meta}>
            {r.status === 'CONFIRMED'
              ? 'Confirmado'
              : r.status === 'CANCELLED'
                ? 'Cancelado'
                : r.expired
                  ? 'Caducado'
                  : 'Propuesto'}
            {r.myResponse
              ? ` · tú: ${r.myResponse === 'ACCEPTED' ? 'aceptas' : r.myResponse === 'DECLINED' ? 'no puedes' : 'pendiente'}`
              : ''}
          </Text>
        </Pressable>
      ))}

      {canInvite ? (
        <View style={styles.section}>
          <Pressable
            style={styles.button}
            onPress={() => inviteMutation.mutate()}
            disabled={inviteMutation.isPending}
          >
            <Text style={styles.buttonText}>Generar invitación</Text>
          </Pressable>
          {inviteMutation.isError ? (
            <Text style={styles.error}>{getApiErrorMessage(inviteMutation.error)}</Text>
          ) : null}
          {invitation ? (
            <View style={styles.inviteBox}>
              <Text style={styles.inviteCode}>{invitation.code}</Text>
              <Text style={styles.meta}>
                Caduca: {new Date(invitation.expiresAt).toLocaleString()}
              </Text>
              <Text style={styles.meta}>
                Este código solo se muestra una vez. Compártelo ahora.
              </Text>
              <Pressable
                style={styles.secondaryButton}
                onPress={() =>
                  void Share.share({
                    message: `Únete a ${band.data.name} con el código ${invitation.code}`,
                  })
                }
              >
                <Text style={styles.secondaryButtonText}>Compartir</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      ) : null}

      <Text style={styles.sectionTitle}>Miembros</Text>
      {members.isError ? (
        <Text style={styles.error}>{getApiErrorMessage(members.error)}</Text>
      ) : null}
      {(members.data ?? []).map((item) => {
        const instruments = item.instruments ?? [];
        return (
          <Pressable
            key={item.userId}
            style={[styles.member, styles.memberRow]}
            onPress={() => openMemberActions(item)}
          >
            <Avatar
              userId={item.userId}
              displayName={item.displayName}
              avatarUpdatedAt={item.avatarUpdatedAt}
              size={40}
            />
            <View style={styles.memberText}>
              <Text style={styles.memberName}>{item.displayName}</Text>
              <Text style={styles.meta}>
                {item.role === 'OWNER'
                  ? 'Propietario'
                  : item.role === 'ADMIN'
                    ? 'Admin'
                    : 'Miembro'}
              </Text>
              {instruments.length > 0 ? (
                <Text style={styles.meta}>{instruments.map(instrumentLabel).join(', ')}</Text>
              ) : null}
            </View>
          </Pressable>
        );
      })}

      {me.data && myMember ? (
        <View style={styles.myInstruments}>
          <Text style={styles.sectionTitle}>Mis instrumentos en este grupo</Text>
          <MyBandInstruments
            key={myMember.instruments.join(',')}
            bandId={id}
            profileInstruments={me.data.instruments}
            bandInstruments={myMember.instruments}
          />
        </View>
      ) : null}
      {band.data.role !== 'OWNER' ? (
        <Pressable
          style={styles.dangerButton}
          onPress={() => leaveMutation.mutate()}
          disabled={leaveMutation.isPending}
        >
          <Text style={styles.buttonText}>Salir del grupo</Text>
        </Pressable>
      ) : null}
      {leaveMutation.isError ? (
        <Text style={styles.error}>{getApiErrorMessage(leaveMutation.error)}</Text>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, gap: 10, backgroundColor: '#ffffff' },
  center: { flex: 1 },
  title: { fontSize: 22, fontWeight: '700', color: '#111827' },
  meta: { fontSize: 13, color: '#6b7280' },
  section: { gap: 8, marginTop: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '600', marginTop: 16, color: '#111827' },
  participant: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  error: { color: '#b91c1c', fontSize: 13 },
  button: { backgroundColor: '#111827', borderRadius: 8, padding: 14, alignItems: 'center' },
  buttonText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
  secondaryButton: {
    borderWidth: 1,
    borderColor: '#111827',
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
  },
  secondaryButtonText: { color: '#111827', fontWeight: '600' },
  dangerButton: {
    backgroundColor: '#b91c1c',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    marginTop: 12,
  },
  inviteBox: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 12, gap: 6 },
  inviteCode: { fontSize: 22, fontWeight: '700', letterSpacing: 2, color: '#111827' },
  member: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  memberName: { fontSize: 16, color: '#111827' },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  memberText: { flex: 1, gap: 2 },
  myInstruments: { gap: 8 },
});
