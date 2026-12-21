import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { getApiErrorMessage } from '@/api/errors';
import { Button } from '@/components/ui/Button';
import { InstrumentChips } from '@/components/ui/InstrumentChips';
import { useThemedStyles } from '@/components/ui/useThemedStyles';
import { INSTRUMENTS, type Instrument } from '@/lib/instruments';
import { fontSize, space, type ThemeColors } from '@/theme/tokens';
import { updateMyBandInstruments } from './bandsApi';

/** Qué instrumentos toco en este grupo. Solo se puede elegir entre los de mi perfil. */
export function MyBandInstruments({
  bandId,
  profileInstruments,
  bandInstruments,
}: {
  bandId: string;
  profileInstruments: Instrument[];
  bandInstruments: Instrument[];
}) {
  const styles = useThemedStyles(makeStyles);
  const queryClient = useQueryClient();
  const [value, setValue] = useState<Instrument[]>(bandInstruments);

  const options = INSTRUMENTS.filter((item) => profileInstruments.includes(item.code));
  const dirty =
    value.length !== bandInstruments.length ||
    value.some((code) => !bandInstruments.includes(code));

  const save = useMutation({
    mutationFn: () => updateMyBandInstruments(bandId, value),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bands', bandId, 'members'] }),
    onError: (error) =>
      Alert.alert('No se pudieron guardar tus instrumentos', getApiErrorMessage(error)),
  });

  if (options.length === 0) {
    return (
      <Text style={styles.hint}>
        Todavía no tienes instrumentos en tu perfil. Añádelos en Mi perfil para elegir cuáles tocas
        aquí.
      </Text>
    );
  }

  return (
    <View style={styles.wrap}>
      <InstrumentChips options={options} selected={value} onChange={setValue} />
      <Button
        label="Guardar en este grupo"
        onPress={() => save.mutate()}
        disabled={!dirty}
        loading={save.isPending}
      />
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    wrap: { gap: space.md },
    hint: { fontSize: fontSize.caption, color: c.textSecondary },
  });
}
