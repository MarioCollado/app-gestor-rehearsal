import { useEffect, type ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useRouter, useSegments, type Href } from 'expo-router';
import { useSession } from './SessionProvider';

/** Redirige según el estado de sesión: sin sesión, al login; con sesión, fuera de las pantallas de auth. */
export function AuthGate({ children }: { children: ReactNode }) {
  const { status } = useSession();
  const segments = useSegments();
  const router = useRouter();
  const inAuthGroup = (segments as string[])[0] === '(auth)';

  useEffect(() => {
    if (status === 'loading') return;
    if (status === 'signedOut' && !inAuthGroup) {
      router.replace('/(auth)/login' as Href);
    } else if (status === 'signedIn' && inAuthGroup) {
      router.replace('/' as Href);
    }
  }, [status, inAuthGroup, router]);

  if (status === 'loading') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }
  return <>{children}</>;
}
