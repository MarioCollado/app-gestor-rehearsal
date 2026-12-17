import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { getMe } from '@/features/auth/authApi';
import { useSession } from '@/features/auth/SessionProvider';

export default function HomeScreen() {
  const { signOut } = useSession();
  const profile = useQuery({ queryKey: ['users', 'me'], queryFn: getMe });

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
      <Pressable style={styles.button} onPress={() => void signOut()}>
        <Text style={styles.buttonText}>Cerrar sesión</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 16, backgroundColor: '#ffffff' },
  card: { gap: 6, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#e5e7eb' },
  title: { fontSize: 20, fontWeight: '700', color: '#111827' },
  text: { fontSize: 14, color: '#374151' },
  error: { color: '#b91c1c' },
  button: { backgroundColor: '#111827', borderRadius: 8, padding: 14, alignItems: 'center' },
  buttonText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
});
