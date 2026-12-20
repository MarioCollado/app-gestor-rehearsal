import { useQuery } from '@tanstack/react-query';
import { Link, type Href } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { getMe } from '@/features/auth/authApi';
import { useSession } from '@/features/auth/SessionProvider';
import { listNotifications } from '@/features/notifications/notificationsApi';

export default function HomeScreen() {
  const { signOut } = useSession();
  const profile = useQuery({ queryKey: ['users', 'me'], queryFn: getMe });
  const notifications = useQuery({ queryKey: ['notifications'], queryFn: listNotifications });
  const unread = (notifications.data ?? []).filter((item) => !item.readAt).length;

  return (
    <View style={styles.container}>
      {profile.isPending ? <ActivityIndicator /> : null}
      {profile.isError ? (
        <Text style={styles.error}>{getApiErrorMessage(profile.error)}</Text>
      ) : null}
      {profile.data ? (
        <View style={styles.card}>
          <Text style={styles.title}>{profile.data.displayName}</Text>
          <Text style={styles.text}>{profile.data.email}</Text>
          <Text style={styles.text}>Zona horaria: {profile.data.timezone}</Text>
        </View>
      ) : null}
      <Link href={'/bands' as Href} style={styles.link}>
        Mis grupos
      </Link>
      <Link href={'/availability' as Href} style={styles.link}>
        Mi disponibilidad
      </Link>
      <Link href={'/profile' as Href} style={styles.link}>
        Mi perfil
      </Link>
      <Link href={'/my-calendar' as Href} style={styles.link}>
        Mi calendario
      </Link>
      <Link href={'/notifications' as Href} style={styles.link}>
        Notificaciones{unread > 0 ? ` (${unread})` : ''}
      </Link>
      <Pressable style={styles.button} onPress={() => void signOut()}>
        <Text style={styles.buttonText}>Cerrar sesión</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 16, backgroundColor: '#ffffff' },
  link: { color: '#2563eb', fontSize: 16, textAlign: 'center' },
  card: { gap: 6, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#e5e7eb' },
  title: { fontSize: 20, fontWeight: '700', color: '#111827' },
  text: { fontSize: 14, color: '#374151' },
  error: { color: '#b91c1c' },
  button: { backgroundColor: '#111827', borderRadius: 8, padding: 14, alignItems: 'center' },
  buttonText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
});
