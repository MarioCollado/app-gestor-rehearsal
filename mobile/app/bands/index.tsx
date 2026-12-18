import { useQuery } from '@tanstack/react-query';
import { Link, type Href } from 'expo-router';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { listBands } from '@/features/bands/bandsApi';

export default function BandsScreen() {
  const bands = useQuery({ queryKey: ['bands'], queryFn: listBands });

  if (bands.isPending) {
    return <ActivityIndicator style={styles.center} />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.actions}>
        <Link href={'/bands/new' as Href} style={styles.action}>
          Crear grupo
        </Link>
        <Link href={'/bands/join' as Href} style={styles.action}>
          Unirse con código
        </Link>
      </View>

      {bands.isError ? <Text style={styles.error}>{getApiErrorMessage(bands.error)}</Text> : null}

      <FlatList
        data={bands.data}
        keyExtractor={(band) => band.id}
        ListEmptyComponent={<Text style={styles.empty}>Todavía no perteneces a ningún grupo.</Text>}
        renderItem={({ item }) => (
          <Link href={`/bands/${item.id}` as Href} style={styles.item}>
            <Text style={styles.itemTitle}>{item.name}</Text>
            <Text style={styles.itemMeta}>
              {item.role === 'OWNER' ? 'Propietario' : item.role === 'ADMIN' ? 'Admin' : 'Miembro'}
            </Text>
          </Link>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 12, backgroundColor: '#ffffff' },
  center: { flex: 1 },
  actions: { flexDirection: 'row', gap: 16 },
  action: { color: '#2563eb', fontSize: 16 },
  item: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  itemTitle: { fontSize: 17, fontWeight: '600', color: '#111827' },
  itemMeta: { fontSize: 13, color: '#6b7280', marginTop: 2 },
  empty: { color: '#6b7280', textAlign: 'center', marginTop: 32 },
  error: { color: '#b91c1c' },
});
