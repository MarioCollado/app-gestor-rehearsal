import { Stack } from 'expo-router';

export default function BandsLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Mis grupos' }} />
      <Stack.Screen name="new" options={{ title: 'Nuevo grupo' }} />
      <Stack.Screen name="join" options={{ title: 'Unirse con código' }} />
      <Stack.Screen name="[id]" options={{ title: 'Grupo' }} />
    </Stack>
  );
}
