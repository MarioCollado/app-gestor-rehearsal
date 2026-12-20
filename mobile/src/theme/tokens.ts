/**
 * Tokens de diseño Soft Glass Monochrome. Colores semánticos usados solo para estados.
 * Cada color semántico tiene variante para tema claro y oscuro, con contraste de texto WCAG AA.
 */
export type ThemeMode = 'light' | 'dark';

export const palette = {
  light: {
    background: '#F4F5F6',
    surface: '#FFFFFF',
    surfaceSecondary: '#ECEEF0',
    glassSurface: 'rgba(255,255,255,0.72)',
    border: '#E3E5E8',
    borderStrong: '#D5D8DC',
    textPrimary: '#17191C',
    textSecondary: '#5F636A',
    textDisabled: '#8A8F96',
    primary: '#17191C',
    onPrimary: '#FFFFFF',
    success: '#15803D',
    successSurface: '#DCFCE7',
    warning: '#B45309',
    warningSurface: '#FEF3C7',
    confirmed: '#6D28D9',
    confirmedSurface: '#EDE9FE',
    danger: '#B91C1C',
    dangerSurface: '#FEE2E2',
    neutral: '#5F636A',
    neutralSurface: '#ECEEF0',
  },
  dark: {
    background: '#101214',
    surface: '#1A1D20',
    surfaceSecondary: '#202428',
    glassSurface: 'rgba(36,40,43,0.80)',
    border: '#34383D',
    borderStrong: '#454A50',
    textPrimary: '#F2F3F4',
    textSecondary: '#A0A5AB',
    textDisabled: '#7C838A',
    primary: '#F2F3F4',
    onPrimary: '#17191C',
    success: '#4ADE80',
    successSurface: '#14532D',
    warning: '#FBBF24',
    warningSurface: '#451A03',
    confirmed: '#C4B5FD',
    confirmedSurface: '#2E1065',
    danger: '#F87171',
    dangerSurface: '#450A0A',
    neutral: '#A0A5AB',
    neutralSurface: '#202428',
  },
} as const;

export type ThemeColors = { [K in keyof (typeof palette)['light']]: string };

/** Escala de 4 px. Úsala en lugar de números sueltos. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, section: 32 } as const;

export const radius = { control: 8, card: 12, panel: 16 } as const;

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
