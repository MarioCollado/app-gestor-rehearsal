import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { Stack, useRouter, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { InstrumentTags } from '@/components/ui/InstrumentTags';
import { NavCard } from '@/components/ui/NavCard';
import { ErrorState, LoadingState } from '@/components/ui/StateView';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { getMe } from '@/features/auth/authApi';
import { useSession } from '@/features/auth/SessionProvider';
import { listNotifications } from '@/features/notifications/notificationsApi';
import { fontSize, groupColors, hitSize, space, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

export default function HomeScreen() {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useTheme();
  const router = useRouter();
  const { signOut } = useSession();
  const profile = useQuery({ queryKey: ['users', 'me'], queryFn: getMe });
  const notifications = useQuery({ queryKey: ['notifications'], queryFn: listNotifications });
  const unread = (notifications.data ?? []).filter((item) => !item.readAt).length;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                unread > 0 ? `Notificaciones, ${unread} sin leer` : 'Notificaciones'
              }
              onPress={() => router.push('/notifications' as Href)}
              style={styles.bell}
            >
              <Ionicons name="notifications-outline" size={24} color={colors.textPrimary} />
              {unread > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{unread > 9 ? '9+' : unread}</Text>
                </View>
              ) : null}
            </Pressable>
          ),
        }}
      />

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
          <Text style={styles.meta}>{profile.data.timezone}</Text>
          <InstrumentTags instruments={profile.data.instruments} />
        </Card>
      ) : null}

      <View style={styles.nav}>
        <NavCard href="/bands" label="GRUPO" icon="people" accent={colors.primary} />
        <NavCard href="/my-calendar" label="CALENDARIO" icon="calendar" accent={colors.confirmed} />
        <NavCard href="/profile" label="PERFIL" icon="person" accent={colors.neutral} />
        <NavCard href="/friends" label="AMIGOS" icon="heart" accent={groupColors[2]} />
      </View>

      <Text style={styles.beta}>
        Versión de prueba: los grupos, ensayos y fotos pueden verlos los miembros de tus grupos.
      </Text>
      <Button label="Cerrar sesión" variant="secondary" onPress={() => void signOut()} />
      <Button
        label="Eliminar cuenta"
        variant="text"
        onPress={() => router.push('/delete-account' as Href)}
      />
    </ScrollView>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    container: { padding: space.lg, gap: space.lg, backgroundColor: c.background, flexGrow: 1 },
    hero: { padding: space.xl, gap: space.xs, alignItems: 'center' },
    name: { fontSize: fontSize.title, fontWeight: '600', color: c.textPrimary },
    meta: { fontSize: fontSize.caption, color: c.textSecondary },
    nav: { gap: space.md },
    bell: {
      minWidth: hitSize,
      minHeight: hitSize,
      alignItems: 'center',
      justifyContent: 'center',
    },
    badge: {
      position: 'absolute',
      top: 6,
      right: 4,
      minWidth: 18,
      height: 18,
      paddingHorizontal: 4,
      borderRadius: 9,
      backgroundColor: c.danger,
      alignItems: 'center',
      justifyContent: 'center',
    },
    beta: { fontSize: fontSize.caption, color: c.textSecondary, textAlign: 'center' },
    badgeText: { color: c.onPrimary, fontSize: 11, fontWeight: '700' },
  });
}
