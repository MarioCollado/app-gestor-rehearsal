import { Stack } from 'expo-router';
import { useScreenOptions } from '@/theme/screenOptions';

export default function BandDetailLayout() {
  const screenOptions = useScreenOptions();
  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" options={{ title: 'Grupo' }} />
      <Stack.Screen name="calendar" options={{ title: 'Calendario' }} />
      <Stack.Screen name="propose" options={{ title: 'Agendar un ensayo' }} />
      <Stack.Screen name="rehearsal/[rid]" options={{ title: 'Ensayo' }} />
    </Stack>
  );
}
