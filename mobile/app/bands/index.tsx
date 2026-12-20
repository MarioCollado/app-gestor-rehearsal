import { useQuery } from '@tanstack/react-query';
import { type Href } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { BentoLink } from '@/components/ui/BentoLink';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateView';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { listBands } from '@/features/bands/bandsApi';
import { space, type ThemeColors } from '@/theme/tokens';

const ROLE_LABEL: Record<string, string> = {
  OWNER: 'Propietario',
  ADMIN: 'Admin',
  MEMBER: 'Miembro',
};

export default function BandsScreen() {
  const styles = useThemedStyles(makeStyles);
  const bands = useQuery({ queryKey: ['bands'], queryFn: listBands });

  if (bands.isPending) return <LoadingState />;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.grid}>
        <BentoLink href="/bands/new" title="Crear grupo" initial="+" detail="Nuevo grupo" />
        <BentoLink
          href="/bands/join"
          title="Unirse con código"
          initial="U"
          detail="Grupo existente"
        />
      </View>
      {bands.isError ? <ErrorState message={getApiErrorMessage(bands.error)} /> : null}
      {!bands.isError && bands.data?.length === 0 ? (
        <EmptyState message="Todavía no perteneces a ningún grupo. Crea uno o únete con un código." />
      ) : null}
      <View style={styles.grid}>
        {(bands.data ?? []).map((band) => (
          <BentoLink
            key={band.id}
            href={`/bands/${band.id}` as Href}
            title={band.name}
            initial={band.name.charAt(0).toUpperCase()}
            detail={ROLE_LABEL[band.role] ?? 'Miembro'}
          />
        ))}
      </View>
    </ScrollView>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    container: { flexGrow: 1, padding: space.lg, gap: space.md, backgroundColor: c.background },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  });
}
