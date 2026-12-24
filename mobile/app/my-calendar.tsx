import { useQuery } from '@tanstack/react-query';
import { Link, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { Card } from '@/components/ui/Card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateView';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { listMyRehearsals, type MyRehearsal } from '@/features/rehearsals/rehearsalsApi';
import { formatIsoDateDMY, formatTime, toIsoDate } from '@/lib/dates';
import { fontSize, hitSize, radius, space, type ThemeColors } from '@/theme/tokens';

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

function deviceZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC';
}

export default function MyCalendarScreen() {
  const styles = useThemedStyles(makeStyles);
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
      <Card style={styles.hero}>
        <Text style={styles.title}>
          {MONTHS[monthStart.getMonth()]} {monthStart.getFullYear()}
        </Text>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Anterior"
            style={styles.navButton}
            onPress={() =>
              setMonthStart(new Date(monthStart.getFullYear(), monthStart.getMonth() - 1, 1))
            }
          >
            <Text style={styles.nav}>Anterior</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Siguiente"
            style={styles.navButton}
            onPress={() =>
              setMonthStart(new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1))
            }
          >
            <Text style={styles.nav}>Siguiente</Text>
          </Pressable>
        </View>
      </Card>
      {rehearsals.isPending ? <LoadingState /> : null}
      {rehearsals.isError ? <ErrorState message={getApiErrorMessage(rehearsals.error)} /> : null}
      <Card style={styles.calendar}>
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
              return (
                <Pressable
                  key={index}
                  accessibilityRole="button"
                  accessibilityLabel={formatIsoDateDMY(iso)}
                  accessibilityState={{ selected: selected === iso, disabled: items.length === 0 }}
                  style={[
                    styles.cell,
                    hasConfirmed && styles.confirmed,
                    items.length > 0 && !hasConfirmed && styles.proposed,
                    selected === iso && styles.selected,
                  ]}
                  onPress={() => items.length > 0 && setSelected(iso)}
                >
                  <Text style={[styles.dayNumber, date < today && styles.pastText]}>
                    {date.getDate()}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
        <View style={styles.legend}>
          <Text style={styles.legendItem}>
            <Text style={styles.confirmedText}>■</Text> Confirmado
          </Text>
          <Text style={styles.legendItem}>
            <Text style={styles.proposedText}>■</Text> Propuesto
          </Text>
        </View>
      </Card>
      {selected ? (
        <Card>
          <Text style={styles.detailTitle}>{selected}</Text>
          {selectedItems.length === 0 ? <EmptyState message="No tienes ensayos este día." /> : null}
          {selectedItems.map((item) => (
            <Link key={item.id} href={`/bands/${item.bandId}/rehearsal/${item.id}` as Href} asChild>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={item.bandName}
                style={styles.item}
              >
                <Text style={styles.detailTitle}>{item.bandName}</Text>
                <Text style={styles.detail}>
                  {formatTime(item.startsAt)} – {formatTime(item.endsAt)} ·{' '}
                  {item.status === 'CONFIRMED' ? 'Confirmado' : 'Propuesto'}
                  {item.expired ? ' · caducado' : ''}
                </Text>
                {item.location ? <Text style={styles.detail}>Lugar: {item.location}</Text> : null}
              </Pressable>
            </Link>
          ))}
        </Card>
      ) : null}
    </ScrollView>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    container: { flexGrow: 1, padding: space.lg, gap: space.md, backgroundColor: c.background },
    hero: { padding: space.xl, gap: space.md },
    title: { fontSize: fontSize.title, fontWeight: '600', color: c.textPrimary },
    header: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md },
    navButton: {
      minHeight: hitSize,
      justifyContent: 'center',
      paddingHorizontal: space.md,
      borderRadius: radius.control,
      borderWidth: 1,
      borderColor: c.border,
    },
    nav: { color: c.textPrimary, fontSize: fontSize.body },
    calendar: { padding: space.sm, gap: space.xs },
    weekRow: { flexDirection: 'row', gap: space.xs },
    weekday: {
      flex: 1,
      textAlign: 'center',
      color: c.textSecondary,
      fontSize: fontSize.caption,
      paddingVertical: space.xs,
    },
    cell: {
      flex: 1,
      minHeight: hitSize,
      borderRadius: radius.control,
      alignItems: 'center',
      justifyContent: 'center',
    },
    confirmed: { backgroundColor: c.confirmedSurface },
    proposed: { backgroundColor: c.warningSurface },
    selected: { borderWidth: 1, borderColor: c.textPrimary },
    dayNumber: { fontSize: fontSize.bodySmall, color: c.textPrimary },
    pastText: { color: c.textSecondary },
    confirmedText: { color: c.confirmed },
    proposedText: { color: c.warning },
    legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, padding: space.xs },
    legendItem: { fontSize: fontSize.caption, color: c.textSecondary },
    detailTitle: { fontSize: fontSize.body, fontWeight: '600', color: c.textPrimary },
    detail: { fontSize: fontSize.caption, color: c.textSecondary },
    item: {
      minHeight: hitSize,
      gap: space.xs,
      paddingVertical: space.sm,
      borderTopWidth: 1,
      borderColor: c.border,
    },
  });
}
