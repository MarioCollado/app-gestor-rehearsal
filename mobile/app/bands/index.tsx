import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useRouter, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { Card } from '@/components/ui/Card';
import { ErrorState, LoadingState } from '@/components/ui/StateView';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import {
  acceptBandOffer,
  declineBandOffer,
  listBandOffers,
  listBands,
} from '@/features/bands/bandsApi';
import { Button } from '@/components/ui/Button';
import type { Band } from '@/features/bands/types';
import { fontSize, groupColorOf, radius, space, type ThemeColors } from '@/theme/tokens';

const ROLE_LABEL: Record<string, string> = {
  OWNER: 'Propietario',
  ADMIN: 'Admin',
  MEMBER: 'Miembro',
};

export default function BandsScreen() {
  const styles = useThemedStyles(makeStyles);
  const queryClient = useQueryClient();
  const bands = useQuery({ queryKey: ['bands'], queryFn: listBands });
  const offers = useQuery({ queryKey: ['band-offers'], queryFn: listBandOffers });
  const refreshBands = () => {
    void queryClient.invalidateQueries({ queryKey: ['bands'] });
    void queryClient.invalidateQueries({ queryKey: ['band-offers'] });
  };
  const accept = useMutation({ mutationFn: acceptBandOffer, onSuccess: refreshBands });
  const decline = useMutation({ mutationFn: declineBandOffer, onSuccess: refreshBands });

  if (bands.isPending) return <LoadingState />;

  const hasBands = (bands.data ?? []).length > 0;

  return (
    <ScrollView contentContainerStyle={[styles.container, !hasBands && styles.centered]}>
      {bands.isError ? <ErrorState message={getApiErrorMessage(bands.error)} /> : null}
      {(offers.data ?? []).map((offer) => (
        <Card key={offer.bandId} style={styles.offerCard}>
          <Text style={styles.offerTitle}>Te han invitado a {offer.bandName}</Text>
          <View style={styles.offerActions}>
            <View style={styles.offerAction}>
              <Button
                label="Aceptar"
                onPress={() => accept.mutate(offer.bandId)}
                disabled={accept.isPending || decline.isPending}
              />
            </View>
            <View style={styles.offerAction}>
              <Button
                label="Rechazar"
                variant="secondary"
                onPress={() => decline.mutate(offer.bandId)}
                disabled={accept.isPending || decline.isPending}
              />
            </View>
          </View>
        </Card>
      ))}
      {accept.isError ? <Text style={styles.error}>{getApiErrorMessage(accept.error)}</Text> : null}
      {decline.isError ? (
        <Text style={styles.error}>{getApiErrorMessage(decline.error)}</Text>
      ) : null}
      {(bands.data ?? []).map((band) => (
        <BandCard key={band.id} band={band} />
      ))}
      <ActionCard hasBands={hasBands} />
    </ScrollView>
  );
}

function BandCard({ band }: { band: Band }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Link href={`/bands/${band.id}` as Href} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={band.name}
        style={styles.bandPressable}
      >
        <Card style={styles.bandCard}>
          <View style={[styles.bandIcon, { backgroundColor: groupColorOf(band.colorKey) }]}>
            <MaterialCommunityIcons name="account-group" size={28} color={styles.groupInk.color} />
          </View>
          <View style={styles.bandInfo}>
            <Text style={styles.bandName}>{band.name}</Text>
            <Text style={styles.bandRole}>{ROLE_LABEL[band.role] ?? 'Miembro'}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={styles.chevron.color} />
        </Card>
      </Pressable>
    </Link>
  );
}

/**
 * Crear grupo (+) y unirse con código (código de barras + "+").
 * Sin grupos ocupa el centro de la pantalla; con grupos aparece debajo de la lista.
 */
function ActionCard({ hasBands }: { hasBands: boolean }) {
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  return (
    <Card style={[styles.actionCard, hasBands && styles.actionCardCompact]}>
      <View style={styles.actionRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Crear grupo"
          onPress={() => router.push('/bands/new' as Href)}
          style={({ pressed }) => [styles.actionTile, pressed && styles.pressed]}
        >
          <Ionicons name="add" size={44} color={styles.actionIcon.color} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Unirse a un grupo con código"
          onPress={() => router.push('/bands/join' as Href)}
          style={({ pressed }) => [styles.actionTile, pressed && styles.pressed]}
        >
          <View>
            <Ionicons name="barcode-outline" size={44} color={styles.actionIcon.color} />
            <View style={styles.plusBadge}>
              <Ionicons name="add" size={14} color={styles.plusBadgeInk.color} />
            </View>
          </View>
        </Pressable>
      </View>
    </Card>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    container: { flexGrow: 1, padding: space.lg, gap: space.md, backgroundColor: c.background },
    centered: { justifyContent: 'center' },
    bandPressable: { borderRadius: radius.card },
    bandCard: { flexDirection: 'row', alignItems: 'center', gap: space.md },
    bandIcon: {
      width: 52,
      height: 52,
      borderRadius: radius.control,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primary,
    },
    groupInk: { color: c.onGroup },
    bandInfo: { flex: 1, gap: space.xs },
    bandName: { fontSize: fontSize.subtitle, fontWeight: '700', color: c.textPrimary },
    bandRole: { fontSize: fontSize.caption, color: c.textSecondary },
    chevron: { color: c.textSecondary },
    offerCard: { gap: space.md },
    offerTitle: { fontSize: fontSize.body, fontWeight: '600', color: c.textPrimary },
    offerActions: { flexDirection: 'row', gap: space.sm },
    offerAction: { flex: 1 },
    error: { color: c.danger, fontSize: fontSize.caption },
    actionCard: { padding: space.xl },
    actionCardCompact: { marginTop: space.sm },
    actionRow: { flexDirection: 'row', justifyContent: 'space-around', gap: space.md },
    actionTile: {
      width: 120,
      height: 120,
      borderRadius: radius.card,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surfaceSecondary,
      borderWidth: 1,
      borderColor: c.border,
    },
    actionIcon: { color: c.textPrimary },
    pressed: { opacity: 0.8 },
    plusBadge: {
      position: 'absolute',
      right: -8,
      bottom: -6,
      width: 22,
      height: 22,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primary,
    },
    plusBadgeInk: { color: c.onPrimary },
  });
}
