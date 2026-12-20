import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { AuthGate } from '@/features/auth/AuthGate';
import { SessionProvider } from '@/features/auth/SessionProvider';
import { createQueryClient } from '@/lib/queryClient';
import { ThemeProvider } from '@/theme/ThemeProvider';

export default function RootLayout() {
  const [queryClient] = useState(createQueryClient);

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          <AuthGate>
            <Stack>
              <Stack.Screen name="index" options={{ title: 'Gestor de Ensayos' }} />
              <Stack.Screen name="(auth)" options={{ headerShown: false }} />
              <Stack.Screen name="bands" options={{ headerShown: false }} />
              <Stack.Screen name="availability" options={{ title: 'Mi disponibilidad' }} />
              <Stack.Screen name="my-calendar" options={{ title: 'Mi calendario' }} />
              <Stack.Screen name="notifications" options={{ title: 'Notificaciones' }} />
              <Stack.Screen name="profile" options={{ title: 'Mi perfil' }} />
            </Stack>
          </AuthGate>
        </SessionProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
