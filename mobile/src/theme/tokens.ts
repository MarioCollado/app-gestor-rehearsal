/**
 * Tokens de diseño Soft Glass Monochrome. Colores semánticos usados solo para estados.
 * Cada color semántico tiene variante para tema claro y oscuro, con contraste de texto WCAG AA.
 */
export type ThemeMode = 'light' | 'dark';

export const palette = {
  light: {
    background: '#F4F5F7',
    surface: '#FFFFFF',
    surfaceSecondary: '#EEF0F3',
    glassSurface: 'rgba(255,255,255,0.8)',
    border: 'rgba(15,23,42,0.08)',
    borderStrong: 'rgba(15,23,42,0.16)',
    textPrimary: '#111418',
    textSecondary: '#5B6470',
    textDisabled: '#9AA1AB',
    primary: '#0284C7',
    onPrimary: '#FFFFFF',
    accent: '#0284C7',
    success: '#15803D',
    successSurface: '#DCFCE7',
    warning: '#B45309',
    warningSurface: '#FEF3C7',
    confirmed: '#6D28D9',
    confirmedSurface: '#EDE9FE',
    danger: '#B91C1C',
    dangerSurface: '#FEE2E2',
    neutral: '#5B6470',
    neutralSurface: '#EEF0F3',
    shadow: '#0F172A',
    onGroup: '#0B0D10',
    glow: 'rgba(15,23,42,0.08)',
  },
  dark: {
    background: '#0B0D10',
    surface: '#16191E',
    surfaceSecondary: '#1D2127',
    glassSurface: 'rgba(22,25,30,0.8)',
    border: 'rgba(255,255,255,0.08)',
    borderStrong: 'rgba(255,255,255,0.16)',
    textPrimary: '#F2F4F7',
    textSecondary: '#9AA3AE',
    textDisabled: '#5C6370',
    primary: '#38BDF8',
    onPrimary: '#0B0D10',
    accent: '#38BDF8',
    success: '#34D399',
    successSurface: 'rgba(52,211,153,0.14)',
    warning: '#FBBF24',
    warningSurface: 'rgba(251,191,36,0.14)',
    confirmed: '#A78BFA',
    confirmedSurface: 'rgba(167,139,250,0.14)',
    danger: '#F87171',
    dangerSurface: 'rgba(248,113,113,0.14)',
    neutral: '#9AA3AE',
    neutralSurface: 'rgba(107,114,128,0.18)',
    shadow: '#000000',
    onGroup: '#0B0D10',
    glow: 'rgba(56,189,248,0.35)',
  },
} as const;

/** Colores de grupo compartidos por todos sus miembros. La clave es la que guarda el backend. */
export const groupPalette = {
  LILA: '#A78BFA',
  AZUL: '#60A5FA',
  ROSA: '#F472B6',
  NARANJA: '#FB923C',
  TURQUESA: '#2DD4BF',
} as const;

export type GroupColorKey = keyof typeof groupPalette;

export const GROUP_COLOR_KEYS = Object.keys(groupPalette) as GroupColorKey[];

/** Lista de colores de grupo en el orden de la paleta. */
export const groupColors = Object.values(groupPalette);

/** Color de un grupo a partir de su clave; si la clave es desconocida, LILA. */
export function groupColorOf(key: string | undefined): string {
  return key !== undefined && key in groupPalette
    ? groupPalette[key as GroupColorKey]
    : groupPalette.LILA;
}

export type ThemeColors = { [K in keyof (typeof palette)['light']]: string };

/** Escala de 4 px. Úsala en lugar de números sueltos. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, section: 32 } as const;

export const radius = { control: 12, card: 20, panel: 16 } as const;

export const fontSize = {
  display: 24,
  title: 20,
  subtitle: 17,
  body: 16,
  bodySmall: 15,
  label: 14,
  caption: 13,
  meta: 12,
} as const;

export const hitSize = 44;
