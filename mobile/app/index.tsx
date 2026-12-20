import { useQuery } from '@tanstack/react-query';
import { Link, type Href } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorState, LoadingState } from '@/components/ui/StateView';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { getMe } from '@/features/auth/authApi';
import { useSession } from '@/features/auth/SessionProvider';
import { listNotifications } from '@/features/notifications/notificationsApi';
import { fontSize, radius, space, type ThemeColors } from '@/theme/tokens';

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
        <Card>
          <Text style={styles.name}>{profile.data.displayName}</Text>
          <Text style={styles.meta}>{profile.data.email}</Text>
          <Text style={styles.meta}>Zona horaria: {profile.data.timezone}</Text>
        </Card>
      ) : null}

      <View style={styles.nav}>
        <NavRow href="/bands" label="Mis grupos" />
        <NavRow href="/availability" label="Mi disponibilidad" />
        <NavRow href="/my-calendar" label="Mi calendario" />
        <NavRow
          href="/notifications"
          label={unread > 0 ? `Notificaciones (${unread})` : 'Notificaciones'}
        />
        <NavRow href="/profile" label="Mi perfil" />
      </View>

      <Button label="Cerrar sesión" variant="secondary" onPress={() => void signOut()} />
    </ScrollView>
  );
}

function NavRow({ href, label }: { href: string; label: string }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Link href={href as Href} style={styles.row}>
      {label}
    </Link>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    container: { padding: space.xl, gap: space.lg, backgroundColor: c.background, flexGrow: 1 },
    name: { fontSize: fontSize.title, fontWeight: '700', color: c.textPrimary },
    meta: { fontSize: fontSize.caption, color: c.textSecondary },
    nav: { gap: space.xs },
    row: {
      minHeight: 48,
      paddingVertical: space.md,
      paddingHorizontal: space.md,
      borderRadius: radius.control,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      fontSize: fontSize.body,
      color: c.textPrimary,
      fontWeight: '500',
      overflow: 'hidden',
    },
  });
}
