import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { TIMEZONES } from '@/lib/timezones';
import type { ThemeColors } from '@/theme/tokens';

interface Props {
  visible: boolean;
  selected: string;
  onSelect: (timezone: string) => void;
  onClose: () => void;
}

/** Selector de zona horaria con buscador. Si la zona actual no está en la lista, se añade al principio. */
export function TimezonePicker({ visible, selected, onSelect, onClose }: Props) {
  const styles = useThemedStyles(makeStyles);
  const [query, setQuery] = useState('');

  const options = useMemo(() => {
    const all = TIMEZONES.includes(selected) ? [...TIMEZONES] : [selected, ...TIMEZONES];
    const needle = query.trim().toLowerCase();
    return needle ? all.filter((zone) => zone.toLowerCase().includes(needle)) : all;
  }, [selected, query]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Zona horaria</Text>
          <Pressable onPress={onClose}>
            <Text style={styles.close}>Cerrar</Text>
          </Pressable>
        </View>
        <TextInput
          style={styles.search}
          placeholder="Buscar (p. ej. Madrid, New_York, Tokyo)"
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <FlatList
          data={options}
          keyExtractor={(zone) => zone}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <Text style={styles.empty}>
              No hay coincidencias. Escribe el nombre completo de la zona (p. ej. Europe/Madrid).
            </Text>
          }
          renderItem={({ item }) => (
            <Pressable
              style={[styles.item, item === selected && styles.itemActive]}
              onPress={() => {
                onSelect(item);
                onClose();
              }}
            >
              <Text style={[styles.itemText, item === selected && styles.itemTextActive]}>
                {item}
              </Text>
            </Pressable>
          )}
        />
      </View>
    </Modal>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, padding: 16, gap: 12, backgroundColor: c.background },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    title: { fontSize: 18, fontWeight: '700', color: c.textPrimary },
    close: { color: c.primary, fontSize: 16 },
    search: {
      borderWidth: 1,
      borderColor: c.borderStrong,
      borderRadius: 8,
      padding: 10,
      fontSize: 16,
    },
    item: {
      paddingVertical: 14,
      paddingHorizontal: 10,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    itemActive: { backgroundColor: c.surfaceSecondary },
    itemText: { fontSize: 15, color: c.textPrimary },
    itemTextActive: { fontWeight: '600', color: c.primary },
    empty: { color: c.textSecondary, textAlign: 'center', marginTop: 32 },
  });
}
