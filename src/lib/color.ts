// ─────────────────────────────────────────────────────────────
//  lib/color.ts
//  Motor de contraste WCAG 2.2 AA para acentos de región.
//  Calcula luminancia relativa sRGB real y ajusta la luminosidad
//  del color fuente (conservando su matiz) hasta garantizar
//  ≥ 4.5:1 sobre --surface-raised, --surface-sunken y fondos
//  tintados en ambos temas (claro y oscuro).
// ─────────────────────────────────────────────────────────────
import type { ResolvedTheme } from '../types/theme';

export type Rgb = [number, number, number];

export const THEME_SURFACES: Record<
  ResolvedTheme,
  { surface: string; raised: string; sunken: string }
> = {
  light: {
    surface: '#f7f4ed',
    // rgb(255 253 248 / 0.88) compuesto sobre #f7f4ed
    raised: '#fefcf7',
    // rgb(243 238 228 / 0.72) compuesto sobre #f7f4ed
    sunken: '#f0ebe0',
  },
  dark: {
    surface: '#090c14',
    // rgb(15 20 34 / 0.82) compuesto sobre #090c14
    raised: '#0e1320',
    // rgb(8 11 19 / 0.65) compuesto sobre #090c14
    sunken: '#080b13',
  },
};

function clampByte(n: number): number {
  return Math.min(255, Math.max(0, Math.round(n)));
}

export function hexToRgb(hex: string): Rgb {
  const raw = hex.replace('#', '').trim();
  const full =
    raw.length === 3
      ? raw
          .split('')
          .map((c) => c + c)
          .join('')
      : raw.padEnd(6, '0').slice(0, 6);
  return [
    parseInt(full.slice(0, 2), 16) || 0,
    parseInt(full.slice(2, 4), 16) || 0,
    parseInt(full.slice(4, 6), 16) || 0,
  ];
}

export function rgbToHex([r, g, b]: Rgb): string {
  const toHex = (n: number) => clampByte(n).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function mixRgb(a: Rgb, b: Rgb, amount: number): Rgb {
  return [
    clampByte(a[0] + (b[0] - a[0]) * amount),
    clampByte(a[1] + (b[1] - a[1]) * amount),
    clampByte(a[2] + (b[2] - a[2]) * amount),
  ];
}

/** Compone un color con transparencia `alpha` (0..1) sobre un fondo opaco. */
export function compositeOver(fgHex: string, alpha: number, bgHex: string): string {
  const fg = hexToRgb(fgHex);
  const bg = hexToRgb(bgHex);
  return rgbToHex([
    fg[0] * alpha + bg[0] * (1 - alpha),
    fg[1] * alpha + bg[1] * (1 - alpha),
    fg[2] * alpha + bg[2] * (1 - alpha),
  ]);
}

/** Luminancia relativa WCAG 2.x en el rango [0, 1]. */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Ratio de contraste WCAG 2.x en el rango [1, 21]. */
export function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Calcula el peor contraste de `fgHex` frente a todas las superficies
 * reales del tema (raised, sunken y badges tintados al 14%–18%).
 */
export function worstThemeContrast(
  fgHex: string,
  theme: ResolvedTheme,
  tintHex = fgHex,
): number {
  const surfaces = THEME_SURFACES[theme];
  const backgrounds = [
    surfaces.raised,
    surfaces.sunken,
    compositeOver(tintHex, 0.16, surfaces.raised),
    compositeOver(tintHex, 0.16, surfaces.sunken),
  ];
  return Math.min(...backgrounds.map((bg) => contrastRatio(fgHex, bg)));
}

const DARK_INK: Rgb = [12, 16, 26];
const BRIGHT_WHITE: Rgb = [248, 250, 252];

/**
 * Devuelve una variante legible del acento garantizando contraste WCAG AA
 * (≥ 4.5:1 por defecto) frente a --surface-raised, --surface-sunken y
 * superficies tintadas en el tema activo, conservando al máximo el matiz original.
 */
export function readableAccent(
  hex: string,
  theme: ResolvedTheme,
  minRatio = 4.5,
): string {
  // Margen de seguridad mínimo para evitar caídas por redondeo de canal 8-bit
  const targetRatio = minRatio + 0.15;
  const baseRgb = hexToRgb(hex);
  const baseHex = rgbToHex(baseRgb);

  if (worstThemeContrast(baseHex, theme, baseHex) >= targetRatio) {
    return baseHex;
  }

  const targetRgb = theme === 'light' ? DARK_INK : BRIGHT_WHITE;

  // Búsqueda binaria del ajuste mínimo necesario para alcanzar el contraste objetivo
  let low = 0;
  let high = 1;
  let best = rgbToHex(targetRgb);

  for (let i = 0; i < 18; i++) {
    const mid = (low + high) / 2;
    const candidate = rgbToHex(mixRgb(baseRgb, targetRgb, mid));
    if (worstThemeContrast(candidate, theme, candidate) >= targetRatio) {
      best = candidate;
      high = mid;
    } else {
      low = mid;
    }
  }

  return best;
}
