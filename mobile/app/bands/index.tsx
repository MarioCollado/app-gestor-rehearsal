import { useQuery } from '@tanstack/react-query';
import { Link, type Href } from 'expo-router';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateView';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { listBands } from '@/features/bands/bandsApi';
import { fontSize, radius, space, type ThemeColors } from '@/theme/tokens';

const ROLE_LABEL: Record<string, string> = {
  OWNER: 'Propietario',
  ADMIN: 'Admin',
  MEMBER: 'Miembro',
};

export default function BandsScreen() {
  const styles = useThemedStyles(makeStyles);
  const bands = useQuery({ queryKey: ['bands'], queryFn: listBands });

  if (bands.isPending) {
    return <LoadingState />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.actions}>
        <Link href={'/bands/new' as Href} asChild>
          <Button
            label="Crear grupo"
            variant="secondary"
            style={styles.actionButton}
            onPress={() => undefined}
          />
        </Link>
        <Link href={'/bands/join' as Href} asChild>
          <Button
            label="Unirse con código"
            variant="secondary"
            style={styles.actionButton}
            onPress={() => undefined}
          />
        </Link>
      </View>

      {bands.isError ? <ErrorState message={getApiErrorMessage(bands.error)} /> : null}

      <FlatList
        data={bands.data}
        keyExtractor={(band) => band.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState message="Todavía no perteneces a ningún grupo. Crea uno o únete con un código." />
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item }) => (
          <Link href={`/bands/${item.id}` as Href} style={styles.item}>
            <Text style={styles.itemTitle}>{item.name}</Text>
            <Text style={styles.itemMeta}>{ROLE_LABEL[item.role] ?? 'Miembro'}</Text>
          </Link>
        )}
      />
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, padding: space.lg, gap: space.md, backgroundColor: c.background },
    actions: { flexDirection: 'row', gap: space.sm },
    actionButton: { flex: 1 },
    list: { gap: 0, flexGrow: 1 },
    separator: { height: 1, backgroundColor: c.border },
    item: {
      minHeight: 56,
      paddingVertical: space.md,
      paddingHorizontal: space.md,
      borderRadius: radius.control,
      backgroundColor: c.surface,
      gap: space.xs,
    },
    itemTitle: { fontSize: fontSize.subtitle, fontWeight: '600', color: c.textPrimary },
    itemMeta: { fontSize: fontSize.caption, color: c.textSecondary },
  });
}
