import { useMemo } from 'react';
import { useTheme } from './ThemeProvider';

/** Cabeceras y fondo de navegación que siguen el tema activo. */
export function useScreenOptions() {
  const { colors } = useTheme();
  return useMemo(
    () => ({
      headerStyle: { backgroundColor: colors.surface },
      headerTintColor: colors.textPrimary,
      headerTitleStyle: { color: colors.textPrimary, fontWeight: '600' as const },
      headerShadowVisible: false,
      contentStyle: { backgroundColor: colors.background },
    }),
    [colors],
  );
}
