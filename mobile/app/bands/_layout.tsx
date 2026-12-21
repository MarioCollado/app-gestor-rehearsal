import { Stack } from 'expo-router';
import { useScreenOptions } from '@/theme/screenOptions';

export default function BandsLayout() {
  const screenOptions = useScreenOptions();
  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" options={{ title: 'Mis grupos' }} />
      <Stack.Screen name="new" options={{ title: 'Nuevo grupo' }} />
      <Stack.Screen name="join" options={{ title: 'Unirse con código' }} />
      <Stack.Screen name="[id]" options={{ headerShown: false }} />
    </Stack>
  );
}
