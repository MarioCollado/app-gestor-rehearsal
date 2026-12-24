import { groupColorOf, groupColors, groupPalette, palette } from '@/theme/tokens';

/** Luminancia relativa WCAG para colores #RRGGBB. */
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('tokens: contraste', () => {
  it.each(['light', 'dark'] as const)(
    'texto principal cumple WCAG AA sobre el fondo (%s)',
    (mode) => {
      const t = palette[mode];
      expect(contrast(t.textPrimary, t.background)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.textPrimary, t.surface)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each(['light', 'dark'] as const)(
    'texto secundario cumple WCAG AA sobre el fondo (%s)',
    (mode) => {
      const t = palette[mode];
      expect(contrast(t.textSecondary, t.background)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it('la tinta de los colores de grupo es legible sobre cada color de grupo', () => {
    groupColors.forEach((color) => {
      expect(contrast(palette.dark.onGroup, color)).toBeGreaterThanOrEqual(4.5);
    });
  });
});

describe('groupColorOf', () => {
  it('cada clave de la paleta devuelve su color', () => {
    expect(groupColorOf('LILA')).toBe(groupPalette.LILA);
    expect(groupColorOf('TURQUESA')).toBe(groupPalette.TURQUESA);
  });

  it('todos los colores de grupo son distintos', () => {
    expect(new Set(groupColors).size).toBe(groupColors.length);
  });

  it('una clave desconocida o vacía cae en LILA', () => {
    expect(groupColorOf('INEXISTENTE')).toBe(groupPalette.LILA);
    expect(groupColorOf('')).toBe(groupPalette.LILA);
    expect(groupColorOf(undefined)).toBe(groupPalette.LILA);
  });
});
