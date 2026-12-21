import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { InstrumentIcons } from '@/components/ui/InstrumentIcons';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateView';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { listFriends, removeFriend } from '@/features/friends/friendsApi';
import { fontSize, space, type ThemeColors } from '@/theme/tokens';

export default function FriendsScreen() {
  const styles = useThemedStyles(makeStyles);
  const queryClient = useQueryClient();
  const friends = useQuery({ queryKey: ['friends'], queryFn: listFriends });
  const remove = useMutation({
    mutationFn: removeFriend,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['friends'] }),
  });

  if (friends.isPending) return <LoadingState />;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {friends.isError ? <ErrorState message={getApiErrorMessage(friends.error)} /> : null}
      {friends.data?.length === 0 ? (
        <EmptyState message="Aún no tienes amigos. Añádelos desde el perfil de un miembro de tu grupo." />
      ) : null}
      {friends.data?.map((friend) => (
        <Card key={friend.userId} style={styles.row}>
          <Avatar
            userId={friend.userId}
            displayName={friend.displayName}
            avatarUpdatedAt={friend.avatarUpdatedAt}
            size={56}
          />
          <View style={styles.info}>
            <Text style={styles.name}>{friend.displayName}</Text>
            <InstrumentIcons instruments={friend.instruments} size={18} />
          </View>
          <Button
            label="Quitar"
            variant="text"
            onPress={() => remove.mutate(friend.userId)}
            disabled={remove.isPending}
          />
        </Card>
      ))}
      {remove.isError ? <Text style={styles.error}>{getApiErrorMessage(remove.error)}</Text> : null}
    </ScrollView>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    container: { flexGrow: 1, padding: space.lg, gap: space.md, backgroundColor: c.background },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
    info: { flex: 1, gap: space.xs },
    name: { fontSize: fontSize.subtitle, fontWeight: '600', color: c.textPrimary },
    error: { color: c.danger, fontSize: fontSize.caption },
  });
}
