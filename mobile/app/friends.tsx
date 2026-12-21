import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { InstrumentTags } from '@/components/ui/InstrumentTags';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateView';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import {
  acceptFriendRequest,
  listFriendRequests,
  listFriends,
  removeFriend,
  type Friend,
} from '@/features/friends/friendsApi';
import { fontSize, space, type ThemeColors } from '@/theme/tokens';

export default function FriendsScreen() {
  const styles = useThemedStyles(makeStyles);
  const queryClient = useQueryClient();
  const friends = useQuery({ queryKey: ['friends'], queryFn: listFriends });
  const requests = useQuery({ queryKey: ['friends', 'requests'], queryFn: listFriendRequests });
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['friends'] });
  const accept = useMutation({ mutationFn: acceptFriendRequest, onSuccess: refresh });
  const remove = useMutation({ mutationFn: removeFriend, onSuccess: refresh });

  if (friends.isPending || requests.isPending) return <LoadingState />;

  const incoming = requests.data?.incoming ?? [];
  const outgoing = requests.data?.outgoing ?? [];
  const accepted = friends.data ?? [];
  const error = friends.error ?? requests.error;
  const nothing = incoming.length + outgoing.length + accepted.length === 0;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {error ? <ErrorState message={getApiErrorMessage(error)} /> : null}
      {nothing ? (
        <EmptyState message="Aún no tienes amigos. Envía una solicitud desde el perfil de un miembro de tu grupo." />
      ) : null}

      {incoming.length > 0 ? <Text style={styles.section}>Solicitudes recibidas</Text> : null}
      {incoming.map((friend) => (
        <FriendRow
          key={friend.userId}
          friend={friend}
          actions={
            <>
              <View style={styles.action}>
                <Button
                  label="Aceptar"
                  onPress={() => accept.mutate(friend.userId)}
                  disabled={accept.isPending}
                />
              </View>
              <View style={styles.action}>
                <Button
                  label="Rechazar"
                  variant="secondary"
                  onPress={() => remove.mutate(friend.userId)}
                  disabled={remove.isPending}
                />
              </View>
            </>
          }
        />
      ))}

      {outgoing.length > 0 ? <Text style={styles.section}>Solicitudes enviadas</Text> : null}
      {outgoing.map((friend) => (
        <FriendRow
          key={friend.userId}
          friend={friend}
          status="Pendiente de aceptar"
          actions={
            <View style={styles.action}>
              <Button
                label="Cancelar solicitud"
                variant="secondary"
                onPress={() => remove.mutate(friend.userId)}
                disabled={remove.isPending}
              />
            </View>
          }
        />
      ))}

      {accepted.length > 0 ? <Text style={styles.section}>Amigos</Text> : null}
      {accepted.map((friend) => (
        <FriendRow
          key={friend.userId}
          friend={friend}
          actions={
            <View style={styles.action}>
              <Button
                label="Quitar amigo"
                variant="text"
                onPress={() => remove.mutate(friend.userId)}
                disabled={remove.isPending}
              />
            </View>
          }
        />
      ))}

      {accept.isError ? <Text style={styles.error}>{getApiErrorMessage(accept.error)}</Text> : null}
      {remove.isError ? <Text style={styles.error}>{getApiErrorMessage(remove.error)}</Text> : null}
    </ScrollView>
  );
}

function FriendRow({
  friend,
  status,
  actions,
}: {
  friend: Friend;
  status?: string;
  actions: React.ReactNode;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Card style={styles.row}>
      <View style={styles.header}>
        <Avatar
          userId={friend.userId}
          displayName={friend.displayName}
          avatarUpdatedAt={friend.avatarUpdatedAt}
          size={56}
        />
        <View style={styles.info}>
          <Text style={styles.name}>{friend.displayName}</Text>
          {status ? <Text style={styles.status}>{status}</Text> : null}
        </View>
      </View>
      <InstrumentTags instruments={friend.instruments} />
      <View style={styles.actions}>{actions}</View>
    </Card>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    container: { flexGrow: 1, padding: space.lg, gap: space.md, backgroundColor: c.background },
    section: {
      marginTop: space.sm,
      fontSize: fontSize.label,
      fontWeight: '700',
      color: c.textSecondary,
      textTransform: 'uppercase',
    },
    row: { gap: space.md },
    header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
    info: { flex: 1, gap: space.xs },
    name: { fontSize: fontSize.subtitle, fontWeight: '600', color: c.textPrimary },
    status: { fontSize: fontSize.caption, color: c.warning },
    actions: { flexDirection: 'row', gap: space.sm },
    action: { flex: 1 },
    error: { color: c.danger, fontSize: fontSize.caption },
  });
}
