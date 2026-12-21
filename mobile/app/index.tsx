import { instrumentLabel } from '@/lib/instruments';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { getApiErrorMessage } from '@/api/errors';
import { BentoLink } from '@/components/ui/BentoLink';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorState, LoadingState } from '@/components/ui/StateView';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { getMe } from '@/features/auth/authApi';
import { useSession } from '@/features/auth/SessionProvider';
import { listNotifications } from '@/features/notifications/notificationsApi';
import { fontSize, space, type ThemeColors } from '@/theme/tokens';

export default function HomeScreen() {
  const styles = useThemedStyles(makeStyles);
  const { signOut } = useSession();
  const profile = useQuery({ queryKey: ['users', 'me'], queryFn: getMe });
  const notifications = useQuery({ queryKey: ['notifications'], queryFn: listNotifications });
  const unread = (notifications.data ?? []).filter((item) => !item.readAt).length;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {profile.isPending ? <LoadingState /> : null}
      {profile.isError ? <ErrorState message={getApiErrorMessage(profile.error)} /> : null}
      {profile.data ? (
        <Card style={styles.hero}>
          <Avatar
            userId={profile.data.id}
            displayName={profile.data.displayName}
            avatarUpdatedAt={profile.data.avatarUpdatedAt}
            size={104}
          />
          <Text style={styles.name}>{profile.data.displayName}</Text>
          <Text style={styles.meta}>{profile.data.email}</Text>
          {profile.data.instruments.length > 0 ? (
            <Text style={styles.meta}>
              {profile.data.instruments.map(instrumentLabel).join(' · ')}
            </Text>
          ) : null}
          <Text style={styles.meta}>Zona horaria: {profile.data.timezone}</Text>
          <Link href="/profile" style={styles.link}>
            Editar perfil y foto
          </Link>
        </Card>
      ) : null}
      <View style={styles.grid}>
        <BentoLink href="/bands" title="Mis grupos" />
        <BentoLink href="/availability" title="Mi disponibilidad" />
        <BentoLink href="/my-calendar" title="Mi calendario" />
        <BentoLink href="/notifications" title="Notificaciones" detail={`${unread} sin leer`} />
        <BentoLink href="/profile" title="Mi perfil" full />
      </View>
      <Button label="Cerrar sesión" variant="secondary" onPress={() => void signOut()} />
    </ScrollView>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    container: { padding: space.lg, gap: space.md, backgroundColor: c.background, flexGrow: 1 },
    hero: { padding: space.xl, gap: space.xs, alignItems: 'center' },
    link: {
      fontSize: fontSize.label,
      color: c.textPrimary,
      fontWeight: '500',
      paddingVertical: space.sm,
    },
    name: { fontSize: fontSize.title, fontWeight: '600', color: c.textPrimary },
    meta: { fontSize: fontSize.caption, color: c.textSecondary },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xl },
  });
}
