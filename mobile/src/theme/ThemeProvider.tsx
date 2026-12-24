import * as SecureStore from 'expo-secure-store';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Appearance, useColorScheme } from 'react-native';
import { palette, type ThemeColors, type ThemeMode } from './tokens';

export type ThemePreference = 'system' | 'light' | 'dark';

const PREFERENCE_KEY = 'rehearsals.themePreference';
const PREFERENCES: ThemePreference[] = ['system', 'light', 'dark'];

interface ThemeContextValue {
  preference: ThemePreference;
  mode: ThemeMode;
  colors: ThemeColors;
  setPreference: (preference: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

/** Preferencia de apariencia: sigue el sistema por defecto y se guarda en el dispositivo. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('system');

  useEffect(() => {
    let active = true;
    SecureStore.getItemAsync(PREFERENCE_KEY)
      .then((stored) => {
        if (active && stored && (PREFERENCES as string[]).includes(stored)) {
          setPreferenceState(stored as ThemePreference);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  // La ventana nativa (fondos de transición, barra de estado) sigue la misma elección que la app.
  useEffect(() => {
    Appearance.setColorScheme(preference === 'system' ? 'auto' : preference);
  }, [preference]);

  const setPreference = (next: ThemePreference) => {
    setPreferenceState(next);
    SecureStore.setItemAsync(PREFERENCE_KEY, next).catch(() => undefined);
  };

  const value = useMemo<ThemeContextValue>(() => {
    const mode: ThemeMode =
      preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;
    return { preference, mode, colors: palette[mode], setPreference };
  }, [preference, systemScheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error('useTheme debe usarse dentro de ThemeProvider.');
  }
  return value;
}
