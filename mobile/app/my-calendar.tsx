import { useQuery } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { listMyRehearsals, type MyRehearsal } from '@/features/rehearsals/rehearsalsApi';
import { formatTime, toIsoDate } from '@/lib/dates';

const WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

/** Zona del dispositivo: es la que usa la app para mostrar las horas. */
function deviceZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC';
}

export default function MyCalendarScreen() {
  const router = useRouter();
  const today = new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
  const [monthStart, setMonthStart] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [selected, setSelected] = useState<string | null>(null);

  const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0);
  const zone = deviceZone();

  const rehearsals = useQuery({
    queryKey: ['me', 'rehearsals', toIsoDate(monthStart), zone],
    queryFn: () => listMyRehearsals(toIsoDate(monthStart), toIsoDate(monthEnd), zone),
  });

  // Agrupa por día local del dispositivo, igual que se muestran las horas.
  const byDate = new Map<string, MyRehearsal[]>();
  for (const rehearsal of rehearsals.data ?? []) {
    const key = toIsoDate(new Date(rehearsal.startsAt));
    byDate.set(key, [...(byDate.get(key) ?? []), rehearsal]);
  }

  const cells: (Date | null)[] = [];
  const leading = (monthStart.getDay() + 6) % 7;
  for (let i = 0; i < leading; i++) cells.push(null);
  for (let day = 1; day <= monthEnd.getDate(); day++) {
    cells.push(new Date(monthStart.getFullYear(), monthStart.getMonth(), day));
  }
  while (cells.length % 7 !== 0) cells.push(null);

  const selectedItems = selected ? (byDate.get(selected) ?? []) : [];

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Pressable
          onPress={() =>
            setMonthStart(new Date(monthStart.getFullYear(), monthStart.getMonth() - 1, 1))
          }
        >
          <Text style={styles.nav}>‹ Anterior</Text>
        </Pressable>
        <Text style={styles.title}>
          {MONTHS[monthStart.getMonth()]} {monthStart.getFullYear()}
        </Text>
        <Pressable
          onPress={() =>
            setMonthStart(new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1))
          }
        >
          <Text style={styles.nav}>Siguiente ›</Text>
        </Pressable>
      </View>

      {rehearsals.isPending ? <ActivityIndicator /> : null}
      {rehearsals.isError ? (
        <Text style={styles.error}>{getApiErrorMessage(rehearsals.error)}</Text>
      ) : null}

      <View style={styles.weekRow}>
        {WEEKDAYS.map((letter) => (
          <Text key={letter} style={styles.weekday}>
            {letter}
          </Text>
        ))}
      </View>

      {Array.from({ length: cells.length / 7 }, (_, week) => (
        <View key={week} style={styles.weekRow}>
          {cells.slice(week * 7, week * 7 + 7).map((date, index) => {
            if (!date) return <View key={index} style={styles.cell} />;
            const iso = toIsoDate(date);
            const items = byDate.get(iso) ?? [];
            const hasConfirmed = items.some((item) => item.status === 'CONFIRMED');
            const isPast = date < today;
            return (
              <Pressable
                key={index}
                style={[
                  styles.cell,
                  hasConfirmed && styles.confirmed,
                  items.length > 0 && !hasConfirmed && styles.proposed,
                  selected === iso && styles.selected,
                ]}
                onPress={() => items.length > 0 && setSelected(iso)}
              >
                <Text style={[styles.dayNumber, isPast && styles.pastText]}>{date.getDate()}</Text>
                {items.length > 0 ? (
                  <Text style={hasConfirmed ? styles.confirmedDot : styles.proposedDot}>●</Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ))}

      <View style={styles.legend}>
        <Text style={styles.legendItem}>
          <Text style={styles.confirmedSwatch}>■</Text> Confirmado
        </Text>
        <Text style={styles.legendItem}>
          <Text style={styles.proposedSwatch}>■</Text> Propuesto
        </Text>
      </View>

      {selected ? (
        <View style={styles.detailBox}>
          <Text style={styles.detailTitle}>{selected}</Text>
          {selectedItems.length === 0 ? (
            <Text style={styles.detail}>No tienes ensayos este día.</Text>
          ) : null}
          {selectedItems.map((item) => (
            <Pressable
              key={item.id}
              style={styles.item}
              onPress={() => router.push(`/bands/${item.bandId}/rehearsal/${item.id}` as Href)}
            >
              <Text style={styles.itemName}>{item.bandName}</Text>
              <Text style={styles.detail}>
                {formatTime(item.startsAt)} – {formatTime(item.endsAt)} ·{' '}
                {item.status === 'CONFIRMED' ? 'Confirmado' : 'Propuesto'}
                {item.expired ? ' · caducado' : ''}
              </Text>
              {item.location ? <Text style={styles.detail}>Lugar: {item.location}</Text> : null}
            </Pressable>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 12, gap: 10, backgroundColor: '#ffffff' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '700', color: '#111827' },
  nav: { color: '#2563eb', fontSize: 15 },
  error: { color: '#b91c1c' },
  weekRow: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', color: '#6b7280', fontSize: 12, paddingVertical: 4 },
  cell: {
    flex: 1,
    minHeight: 48,
    margin: 2,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#ffffff',
  },
  confirmed: { backgroundColor: '#ede9fe', borderColor: '#7c3aed', borderWidth: 2 },
  proposed: { backgroundColor: '#fef3c7', borderColor: '#f59e0b' },
  selected: { borderColor: '#111827', borderWidth: 2 },
  dayNumber: { fontSize: 15, color: '#111827' },
  pastText: { color: '#9ca3af' },
  confirmedDot: { fontSize: 8, color: '#7c3aed', marginTop: 2 },
  proposedDot: { fontSize: 8, color: '#f59e0b', marginTop: 2 },
  confirmedSwatch: { color: '#7c3aed' },
  proposedSwatch: { color: '#f59e0b' },
  legend: { flexDirection: 'row', gap: 16, marginTop: 4 },
  legendItem: { fontSize: 12, color: '#374151' },
  detailBox: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 10, padding: 12, gap: 8 },
  detailTitle: { fontSize: 15, fontWeight: '600', color: '#111827' },
  detail: { fontSize: 14, color: '#374151' },
  item: { gap: 2, paddingVertical: 6 },
  itemName: { fontSize: 15, fontWeight: '600', color: '#2563eb' },
});
