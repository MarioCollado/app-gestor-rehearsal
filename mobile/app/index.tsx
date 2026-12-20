import { useQuery } from '@tanstack/react-query';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { BentoLink } from '@/components/ui/BentoLink';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorState, LoadingState } from '@/components/ui/StateView';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { getMe } from '@/features/auth/authApi';
import { useSession } from '@/features/auth/SessionProvider';
import { listNotifications } from '@/features/notifications/notificationsApi';
import { fontSize, hitSize, radius, space, type ThemeColors } from '@/theme/tokens';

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
          <View style={styles.identity}>
            <View style={styles.initialBox}>
              <Text style={styles.initial}>{profile.data.displayName.charAt(0).toUpperCase()}</Text>
            </View>
            <Text style={styles.name}>{profile.data.displayName}</Text>
          </View>
          <Text style={styles.meta}>{profile.data.email}</Text>
          <Text style={styles.meta}>Zona horaria: {profile.data.timezone}</Text>
        </Card>
      ) : null}
      <View style={styles.grid}>
        <BentoLink href="/bands" title="Mis grupos" initial="G" detail="Grupos" />
        <BentoLink href="/availability" title="Mi disponibilidad" initial="D" detail="Semana" />
        <BentoLink href="/my-calendar" title="Mi calendario" initial="C" detail="Ensayos" />
        <BentoLink
          href="/notifications"
          title="Notificaciones"
          initial="N"
          detail={`${unread} sin leer`}
        />
        <BentoLink href="/profile" title="Mi perfil" initial="P" detail="Datos y apariencia" full />
      </View>
      <Button label="Cerrar sesión" variant="secondary" onPress={() => void signOut()} />
    </ScrollView>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    container: { padding: space.lg, gap: space.md, backgroundColor: c.background, flexGrow: 1 },
    identity: { flexDirection: 'row', alignItems: 'center', gap: space.md },
    initialBox: {
      width: hitSize,
      height: hitSize,
      borderRadius: radius.control,
      backgroundColor: c.surfaceSecondary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    initial: { color: c.textPrimary, fontSize: fontSize.subtitle, fontWeight: '600' },
    hero: { padding: space.xl, gap: space.xs },
    name: { fontSize: fontSize.title, fontWeight: '600', color: c.textPrimary },
    meta: { fontSize: fontSize.caption, color: c.textSecondary },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  });
}
