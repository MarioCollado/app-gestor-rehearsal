import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { getMatches, type MatchDay } from '@/features/calendar/calendarApi';
import { listRehearsals, type RehearsalSummary } from '@/features/rehearsals/rehearsalsApi';
import { formatIsoDateDMY, formatTime, toIsoDate } from '@/lib/dates';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import type { ThemeColors } from '@/theme/tokens';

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

type DayState = 'past' | 'full' | 'partial' | 'none' | 'unknown';

function stateOf(date: Date, today: Date, match: MatchDay | undefined): DayState {
  if (date < today) return 'past';
  if (!match) return 'unknown';
  if (match.fullGroupMatch.available) return 'full';
  if (!match.declaration.complete && match.declaredOverlap.length > 0) return 'partial';
  return 'none';
}

export default function CalendarScreen() {
  const styles = useThemedStyles(makeStyles);
  const { id } = useLocalSearchParams<{ id: string }>();
  const today = new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
  const [monthStart, setMonthStart] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [selected, setSelected] = useState<string | null>(null);

  const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0);
  const queryFrom = monthStart < today ? today : monthStart;
  const hasFutureDays = monthEnd >= today;

  const matches = useQuery({
    queryKey: ['matches', id, toIsoDate(queryFrom), toIsoDate(monthEnd)],
    queryFn: () => getMatches(id, toIsoDate(queryFrom), toIsoDate(monthEnd)),
    enabled: hasFutureDays,
  });

  const byDate = new Map((matches.data ?? []).map((match) => [match.date, match]));

  // Ensayos del mes: los confirmados se resaltan en el calendario del grupo.
  const rehearsals = useQuery({
    queryKey: ['rehearsals', id, 'month', toIsoDate(monthStart)],
    queryFn: () => listRehearsals(id, toIsoDate(monthStart), toIsoDate(monthEnd)),
  });
  const confirmedByDate = new Map<string, RehearsalSummary[]>();
  for (const rehearsal of rehearsals.data ?? []) {
    if (rehearsal.status !== 'CONFIRMED') continue;
    const key = toIsoDate(new Date(rehearsal.startsAt));
    confirmedByDate.set(key, [...(confirmedByDate.get(key) ?? []), rehearsal]);
  }

  const cells: (Date | null)[] = [];
  const leading = (monthStart.getDay() + 6) % 7;
  for (let i = 0; i < leading; i++) cells.push(null);
  for (let day = 1; day <= monthEnd.getDate(); day++) {
    cells.push(new Date(monthStart.getFullYear(), monthStart.getMonth(), day));
  }
  while (cells.length % 7 !== 0) cells.push(null);

  const canGoBack = monthStart > new Date(today.getFullYear(), today.getMonth(), 1);
  const selectedMatch = selected ? byDate.get(selected) : undefined;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Pressable
          disabled={!canGoBack}
          onPress={() =>
            setMonthStart(new Date(monthStart.getFullYear(), monthStart.getMonth() - 1, 1))
          }
        >
          <Text style={[styles.nav, !canGoBack && styles.navDisabled]}>‹ Anterior</Text>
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

      {matches.isPending && hasFutureDays ? <ActivityIndicator /> : null}
      {matches.isError ? (
        <Text style={styles.error}>{getApiErrorMessage(matches.error)}</Text>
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
            const state = stateOf(date, today, byDate.get(iso));
            const confirmed = confirmedByDate.has(iso);
            return (
              <Pressable
                key={index}
                style={[
                  styles.cell,
                  styles[state],
                  confirmed && styles.confirmed,
                  selected === iso && styles.selected,
                ]}
                onPress={() => (state !== 'past' || confirmed) && setSelected(iso)}
              >
                <Text style={[styles.dayNumber, state === 'past' && !confirmed && styles.pastText]}>
                  {date.getDate()}
                </Text>
                {confirmed ? (
                  <Text style={styles.confirmedDot}>●</Text>
                ) : state === 'full' ? (
                  <Text style={styles.dot}>●</Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ))}

      <View style={styles.legend}>
        <Text style={styles.legendItem}>
          <Text style={styles.fullSwatch}>■</Text> Todos disponibles
        </Text>
        <Text style={styles.legendItem}>
          <Text style={styles.partialSwatch}>■</Text> Faltan declaraciones
        </Text>
        <Text style={styles.legendItem}>
          <Text style={styles.confirmedSwatch}>■</Text> Ensayo confirmado
        </Text>
      </View>

      {selected ? (
        <>
          {confirmedByDate.get(selected)?.length ? (
            <ConfirmedRehearsals items={confirmedByDate.get(selected) ?? []} />
          ) : null}
          <DayDetail iso={selected} match={selectedMatch} />
        </>
      ) : null}
    </ScrollView>
  );
}

function ConfirmedRehearsals({ items }: { items: RehearsalSummary[] }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.confirmedBox}>
      <Text style={styles.detailTitle}>Ensayos confirmados</Text>
      {items.map((rehearsal) => (
        <Text key={rehearsal.id} style={styles.detail}>
          {formatTime(rehearsal.startsAt)} – {formatTime(rehearsal.endsAt)}
          {rehearsal.location ? ` · ${rehearsal.location}` : ''}
        </Text>
      ))}
    </View>
  );
}

function DayDetail({ iso, match }: { iso: string; match: MatchDay | undefined }) {
  const styles = useThemedStyles(makeStyles);
  if (!match) {
    return <Text style={styles.detail}>Sin datos para {formatIsoDateDMY(iso)}.</Text>;
  }
  if (match.fullGroupMatch.available) {
    return (
      <View style={styles.detailBox}>
        <Text style={styles.detailTitle}>Todos disponibles · {formatIsoDateDMY(iso)}</Text>
        {match.fullGroupMatch.spans.map((span) => (
          <Text key={span.start} style={styles.detail}>
            {formatTime(span.start)} – {formatTime(span.end)}
          </Text>
        ))}
      </View>
    );
  }
  if (!match.declaration.complete) {
    return (
      <View style={styles.detailBox}>
        <Text style={styles.detailTitle}>Faltan declaraciones · {formatIsoDateDMY(iso)}</Text>
        <Text style={styles.detail}>
          Pendientes: {match.declaration.missing.map((member) => member.displayName).join(', ')}
        </Text>
        {match.declaredOverlap.length > 0 ? (
          <Text style={styles.detail}>
            Entre los que sí han declarado (orientativo):{' '}
            {match.declaredOverlap
              .map((span) => `${formatTime(span.start)}–${formatTime(span.end)}`)
              .join(', ')}
          </Text>
        ) : null}
      </View>
    );
  }
  return (
    <View style={styles.detailBox}>
      <Text style={styles.detailTitle}>Sin franja común · {formatIsoDateDMY(iso)}</Text>
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    container: { padding: 12, gap: 10, backgroundColor: c.background },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    title: { fontSize: 18, fontWeight: '700', color: c.textPrimary },
    nav: { color: c.primary, fontSize: 15 },
    navDisabled: { color: c.textDisabled },
    error: { color: c.danger },
    weekRow: { flexDirection: 'row' },
    weekday: {
      flex: 1,
      textAlign: 'center',
      color: c.textSecondary,
      fontSize: 12,
      paddingVertical: 4,
    },
    cell: {
      flex: 1,
      minHeight: 48,
      margin: 2,
      borderRadius: 8,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: 'transparent',
    },
    full: { backgroundColor: c.successSurface, borderColor: c.success },
    partial: { backgroundColor: c.warningSurface, borderColor: c.warning },
    none: { backgroundColor: c.surfaceSecondary },
    unknown: { backgroundColor: c.surface, borderColor: c.border },
    past: { backgroundColor: c.surface },
    confirmed: { backgroundColor: c.confirmedSurface, borderColor: c.confirmed, borderWidth: 2 },
    confirmedDot: { fontSize: 8, color: c.confirmed, marginTop: 2 },
    confirmedSwatch: { color: c.confirmed },
    confirmedBox: {
      borderWidth: 1,
      borderColor: c.confirmed,
      borderRadius: 10,
      padding: 12,
      gap: 6,
      backgroundColor: c.confirmedSurface,
    },
    selected: { borderColor: c.primary, borderWidth: 2 },
    dayNumber: { fontSize: 15, color: c.textPrimary },
    pastText: { color: c.textDisabled },
    dot: { fontSize: 8, color: c.success, marginTop: 2 },
    legend: { flexDirection: 'row', gap: 16, marginTop: 4 },
    legendItem: { fontSize: 12, color: c.textSecondary },
    fullSwatch: { color: c.success },
    partialSwatch: { color: c.warning },
    detailBox: { borderWidth: 1, borderColor: c.border, borderRadius: 10, padding: 12, gap: 6 },
    detailTitle: { fontSize: 15, fontWeight: '600', color: c.textPrimary },
    detail: { fontSize: 14, color: c.textSecondary },
  });
}
