import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';
import { getMe } from '@/features/auth/authApi';
import { MyBandInstruments } from '@/features/bands/MyBandInstruments';
import { instrumentLabel } from '@/lib/instruments';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import type { GroupColorKey, ThemeColors } from '@/theme/tokens';

import {
  ActivityIndicator,
  Modal,
  Alert,
  ScrollView,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { formatDateDMY, formatWeekdayDate, toIsoDate } from '@/lib/dates';
import { Avatar } from '@/components/ui/Avatar';
import { InstrumentTags } from '@/components/ui/InstrumentTags';
import {
  acceptFriendRequest,
  listFriendRequests,
  listFriends,
  sendFriendRequest,
} from '@/features/friends/friendsApi';
import { listRehearsals, type RehearsalSummary } from '@/features/rehearsals/rehearsalsApi';
import { RehearsalDayCard } from '@/features/rehearsals/RehearsalCard';
import {
  changeMemberRole,
  createInvitation,
  getBand,
  leaveBand,
  listMembers,
  removeMember,
  transferOwnership,
  inviteFriendsToBand,
  setMyPriority,
  setBandColor,
} from '@/features/bands/bandsApi';
import { GroupColorPicker } from '@/components/ui/GroupColorPicker';
import type { BandMember, CreatedInvitation } from '@/features/bands/types';

const ROLE_LABEL: Record<string, string> = {
  OWNER: 'Propietario',
  ADMIN: 'Admin',
  MEMBER: 'Miembro',
};

const PRIORITY_OPTIONS: { value: 1 | 2 | 3; label: string }[] = [
  { value: 1, label: 'Alta' },
  { value: 2, label: 'Media' },
  { value: 3, label: 'Baja' },
];

export default function BandDetailScreen() {
  const styles = useThemedStyles(makeStyles);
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

  const [selectedMember, setSelectedMember] = useState<BandMember | null>(null);
  const [sheetView, setSheetView] = useState<'actions' | 'profile'>('actions');
  const friends = useQuery({ queryKey: ['friends'], queryFn: listFriends });
  const requests = useQuery({ queryKey: ['friends', 'requests'], queryFn: listFriendRequests });
  const friendAction = useMutation({
    mutationFn: ({ action, userId }: { action: 'send' | 'accept'; userId: string }) =>
      action === 'send' ? sendFriendRequest(userId) : acceptFriendRequest(userId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['friends'] }),
  });
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSelected, setPickerSelected] = useState<string[]>([]);
  const memberIds = new Set((members.data ?? []).map((m) => m.userId));
  const candidateFriends = (friends.data ?? []).filter((f) => !memberIds.has(f.userId));
  const inviteFriendsMutation = useMutation({
    mutationFn: () => inviteFriendsToBand(id, pickerSelected),
    onSuccess: () => {
      setPickerOpen(false);
      setPickerSelected([]);
    },
  });
  const relationOf = (userId: string) => {
    if ((friends.data ?? []).some((f) => f.userId === userId)) return 'friend';
    if ((requests.data?.incoming ?? []).some((f) => f.userId === userId)) return 'incoming';
    if ((requests.data?.outgoing ?? []).some((f) => f.userId === userId)) return 'outgoing';
    return 'none';
  };
  const renderFriendControl = (userId: string) => {
    const relation = relationOf(userId);
    if (relation === 'friend') return <Text style={styles.meta}>Ya es tu amigo</Text>;
    if (relation === 'outgoing') {
      return <Text style={styles.meta}>Solicitud enviada, pendiente de que acepte</Text>;
    }
    if (relation === 'incoming') {
      return (
        <Pressable
          accessibilityRole="button"
          style={styles.sheetAction}
          disabled={friendAction.isPending}
          onPress={() => friendAction.mutate({ action: 'accept', userId })}
        >
          <Text style={styles.sheetText}>Aceptar solicitud de amistad</Text>
        </Pressable>
      );
    }
    return (
      <Pressable
        accessibilityRole="button"
        style={styles.sheetAction}
        disabled={friendAction.isPending}
        onPress={() => friendAction.mutate({ action: 'send', userId })}
      >
        <Text style={styles.sheetText}>Enviar solicitud de amistad</Text>
      </Pressable>
    );
  };
  const closeSheet = () => {
    setSelectedMember(null);
    setSheetView('actions');
  };

  const memberActions = (member: BandMember) => {
    const actions: { key: string; text: string; destructive: boolean; run: () => void }[] = [];
    if (member.role === 'OWNER') return actions;
    if (isOwner) {
      actions.push({
        key: 'role',
        text: member.role === 'ADMIN' ? 'Quitar rol de admin' : 'Hacer admin',
        destructive: false,
        run: () =>
          void runManagement(() =>
            changeMemberRole(id, member.userId, member.role === 'ADMIN' ? 'MEMBER' : 'ADMIN'),
          ),
      });
      actions.push({
        key: 'transfer',
        text: 'Transferir propiedad',
        destructive: false,
        run: () => void runManagement(() => transferOwnership(id, member.userId)),
      });
    }
    if (canInvite && member.role === 'MEMBER') {
      actions.push({
        key: 'remove',
        text: 'Expulsar',
        destructive: true,
        run: () => void runManagement(() => removeMember(id, member.userId)),
      });
    }
    return actions;
  };

  const openMemberActions = (member: BandMember) => {
    setSelectedMember(member);
  };

  const inviteMutation = useMutation({
    mutationFn: () => createInvitation(id),
    onSuccess: (created) => setInvitation(created),
  });

  const priorityMutation = useMutation({
    mutationFn: (priority: 1 | 2 | 3) => setMyPriority(id, priority),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bands', id] }),
  });
  const colorMutation = useMutation({
    mutationFn: (colorKey: GroupColorKey) => setBandColor(id, colorKey),
    // Prefijo ['bands']: refresca el grupo y la lista de grupos.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bands'] }),
  });
  const canEditColor = band.data?.role === 'OWNER' || band.data?.role === 'ADMIN';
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

  // Un día con varios ensayos se muestra en una sola tarjeta, ordenados por hora.
  const groupedRehearsals = Object.values(
    (rehearsals.data ?? []).reduce<Record<string, { key: string; rehearsals: RehearsalSummary[] }>>(
      (acc, rehearsal) => {
        const key = toIsoDate(new Date(rehearsal.startsAt));
        (acc[key] ??= { key, rehearsals: [] }).rehearsals.push(rehearsal);
        return acc;
      },
      {},
    ),
  )
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((group) => ({
      key: group.key,
      rehearsals: [...group.rehearsals].sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    }));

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
      {groupedRehearsals.map((group) => (
        <RehearsalDayCard
          key={group.key}
          dayLabel={formatWeekdayDate(group.rehearsals[0].startsAt)}
          rehearsals={group.rehearsals}
          onOpen={(rehearsalId) => router.push(`/bands/${id}/rehearsal/${rehearsalId}` as Href)}
        />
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
              <View style={styles.qrBox}>
                <QRCode value={invitation.code} size={180} />
              </View>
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

      <View style={styles.membersHeader}>
        <Text style={styles.sectionTitle}>Miembros</Text>
        {canInvite ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Añadir amigos al grupo"
            style={styles.addButton}
            onPress={() => setPickerOpen(true)}
          >
            <Ionicons name="add" size={22} color={styles.onPrimaryInk.color} />
          </Pressable>
        ) : null}
      </View>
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

      <View style={styles.myInstruments}>
        <Text style={styles.sectionTitle}>Color del grupo</Text>
        <GroupColorPicker
          value={band.data?.colorKey ?? 'LILA'}
          onChange={(key) => colorMutation.mutate(key)}
          disabled={!canEditColor || colorMutation.isPending}
        />
        {canEditColor ? null : (
          <Text style={styles.meta}>Solo el propietario o un admin puede cambiar el color.</Text>
        )}
        {colorMutation.isError ? (
          <Text style={styles.error}>{getApiErrorMessage(colorMutation.error)}</Text>
        ) : null}
      </View>

      <View style={styles.myInstruments}>
        <Text style={styles.sectionTitle}>Mi prioridad en este grupo</Text>
        <View style={styles.priorityRow}>
          {PRIORITY_OPTIONS.map((option) => {
            const active = band.data.myPriority === option.value;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[styles.priorityChip, active && styles.priorityChipActive]}
                onPress={() => priorityMutation.mutate(option.value)}
                disabled={priorityMutation.isPending}
              >
                <Text style={[styles.priorityText, active && styles.priorityTextActive]}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.meta}>
          Si un ensayo de otro grupo menos prioritario coincide con este, no bloquea las sugerencias
          de este grupo.
        </Text>
        {priorityMutation.isError ? (
          <Text style={styles.error}>{getApiErrorMessage(priorityMutation.error)}</Text>
        ) : null}
      </View>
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
      <Modal
        visible={pickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerOpen(false)}
      >
        <View style={styles.overlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setPickerOpen(false)}
            accessibilityLabel="Cerrar"
          />
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Añadir amigos</Text>
            {candidateFriends.length === 0 ? (
              <Text style={styles.meta}>No tienes amigos pendientes de añadir a este grupo.</Text>
            ) : null}
            {candidateFriends.map((friend) => {
              const checked = pickerSelected.includes(friend.userId);
              return (
                <Pressable
                  key={friend.userId}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked }}
                  accessibilityLabel={friend.displayName}
                  style={styles.pickerRow}
                  onPress={() =>
                    setPickerSelected((current) =>
                      current.includes(friend.userId)
                        ? current.filter((id) => id !== friend.userId)
                        : [...current, friend.userId],
                    )
                  }
                >
                  <Avatar
                    userId={friend.userId}
                    displayName={friend.displayName}
                    avatarUpdatedAt={friend.avatarUpdatedAt}
                    size={36}
                    zoomable={false}
                  />
                  <Text style={styles.memberName}>{friend.displayName}</Text>
                  <Ionicons
                    name={checked ? 'checkmark-circle' : 'ellipse-outline'}
                    size={24}
                    color={checked ? styles.checkOn.color : styles.checkOff.color}
                  />
                </Pressable>
              );
            })}
            {inviteFriendsMutation.isError ? (
              <Text style={styles.error}>{getApiErrorMessage(inviteFriendsMutation.error)}</Text>
            ) : null}
            {candidateFriends.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                style={[styles.button, pickerSelected.length === 0 && styles.buttonDisabled]}
                disabled={pickerSelected.length === 0 || inviteFriendsMutation.isPending}
                onPress={() => inviteFriendsMutation.mutate()}
              >
                <Text style={styles.buttonText}>Enviar invitaciones ({pickerSelected.length})</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </Modal>

      <Modal
        visible={selectedMember !== null}
        transparent
        animationType="fade"
        onRequestClose={closeSheet}
      >
        <View style={styles.overlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={closeSheet}
            accessibilityLabel="Cerrar"
          />
          <View style={styles.sheet}>
            {selectedMember && sheetView === 'profile' ? (
              <View style={styles.profileSummary}>
                <Avatar
                  userId={selectedMember.userId}
                  displayName={selectedMember.displayName}
                  avatarUpdatedAt={selectedMember.avatarUpdatedAt}
                  size={72}
                />
                <Text style={styles.sheetTitle}>{selectedMember.displayName}</Text>
                <Text style={styles.meta}>
                  {ROLE_LABEL[selectedMember.role] ?? 'Miembro'} · desde{' '}
                  {formatDateDMY(new Date(selectedMember.joinedAt))}
                </Text>
                <InstrumentTags instruments={selectedMember.instruments} />
                {selectedMember.userId !== me.data?.id
                  ? renderFriendControl(selectedMember.userId)
                  : null}
                {friendAction.isError ? (
                  <Text style={styles.error}>{getApiErrorMessage(friendAction.error)}</Text>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  style={styles.sheetAction}
                  onPress={() => setSheetView('actions')}
                >
                  <Text style={styles.sheetText}>Volver a las acciones</Text>
                </Pressable>
              </View>
            ) : (
              <>
                <Text style={styles.sheetTitle}>{selectedMember?.displayName}</Text>
                <Pressable
                  accessibilityRole="button"
                  style={styles.sheetAction}
                  onPress={() => setSheetView('profile')}
                >
                  <Text style={styles.sheetText}>Ver perfil</Text>
                </Pressable>
                {selectedMember
                  ? memberActions(selectedMember).map((action) => (
                      <Pressable
                        key={action.key}
                        accessibilityRole="button"
                        style={styles.sheetAction}
                        onPress={() => {
                          closeSheet();
                          action.run();
                        }}
                      >
                        <Text style={action.destructive ? styles.sheetDanger : styles.sheetText}>
                          {action.text}
                        </Text>
                      </Pressable>
                    ))
                  : null}
              </>
            )}
            <Pressable accessibilityRole="button" style={styles.sheetAction} onPress={closeSheet}>
              <Text style={styles.sheetText}>Cerrar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
    sheet: {
      backgroundColor: c.surface,
      borderTopLeftRadius: 16,
      borderTopRightRadius: 16,
      padding: 16,
      gap: 4,
    },
    sheetTitle: { fontSize: 16, fontWeight: '600', color: c.textPrimary, paddingVertical: 8 },
    sheetAction: { minHeight: 48, justifyContent: 'center' },
    sheetText: { fontSize: 16, color: c.textPrimary },
    sheetDanger: { fontSize: 16, color: c.danger },
    profileSummary: { alignItems: 'center', gap: 6, paddingVertical: 8 },
    container: { flexGrow: 1, padding: 20, gap: 10, backgroundColor: c.background },
    center: { flex: 1 },
    title: { fontSize: 22, fontWeight: '700', color: c.textPrimary },
    meta: { fontSize: 13, color: c.textSecondary },
    section: { gap: 8, marginTop: 8 },
    sectionTitle: { fontSize: 16, fontWeight: '600', marginTop: 16, color: c.textPrimary },
    membersHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    addButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primary,
    },
    // Fondo blanco fijo: el QR debe leerse con cámara en cualquier tema.
    qrBox: { alignSelf: 'center', padding: 12, borderRadius: 12, backgroundColor: '#FFFFFF' },
    pickerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
    buttonDisabled: { opacity: 0.5 },
    participant: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: c.border },
    error: { color: c.danger, fontSize: 13 },
    button: { backgroundColor: c.primary, borderRadius: 8, padding: 14, alignItems: 'center' },
    buttonText: { color: c.onPrimary, fontSize: 16, fontWeight: '600' },
    secondaryButton: {
      borderWidth: 1,
      borderColor: c.primary,
      borderRadius: 8,
      padding: 10,
      alignItems: 'center',
    },
    secondaryButtonText: { color: c.textPrimary, fontWeight: '600' },
    dangerButton: {
      backgroundColor: c.danger,
      borderRadius: 8,
      padding: 14,
      alignItems: 'center',
      marginTop: 12,
    },
    inviteBox: {
      borderWidth: 1,
      borderColor: c.borderStrong,
      borderRadius: 8,
      padding: 12,
      gap: 6,
    },
    inviteCode: { fontSize: 22, fontWeight: '700', letterSpacing: 2, color: c.textPrimary },
    member: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.border },
    memberName: { fontSize: 16, color: c.textPrimary },
    memberRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    memberText: { flex: 1, gap: 2 },
    myInstruments: { gap: 8 },
    priorityRow: { flexDirection: 'row', gap: 8 },
    priorityChip: {
      minHeight: 44,
      paddingHorizontal: 14,
      justifyContent: 'center',
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
    },
    priorityChipActive: { backgroundColor: c.primary, borderColor: c.primary },
    priorityText: { fontSize: 14, fontWeight: '600', color: c.textPrimary },
    priorityTextActive: { color: c.onPrimary },
    checkOn: { color: c.success },
    checkOff: { color: c.textSecondary },
    onPrimaryInk: { color: c.onPrimary },
  });
}
