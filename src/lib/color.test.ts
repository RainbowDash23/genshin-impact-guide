import { describe, it, expect } from 'vitest';
import { ALL_REGIONS } from '../data/regions/index';
import {
  THEME_SURFACES,
  contrastRatio,
  readableAccent,
  worstThemeContrast,
} from './color';
import type { ResolvedTheme } from '../types/theme';

const THEMES: ResolvedTheme[] = ['light', 'dark'];

describe('WCAG 2.2 AA contrast verification', () => {
  it.each(THEMES)(
    'guarantees ≥ 4.5:1 contrast for readableAccent and zoneAccent across all 6 regions in %s theme',
    (theme) => {
      for (const region of ALL_REGIONS) {
        const accent = readableAccent(region.color, theme);
        const zoneAccent = readableAccent(region.accentColor, theme);

        const accentMin = worstThemeContrast(accent, theme);
        const zoneMin = worstThemeContrast(zoneAccent, theme);

        expect(
          accentMin,
          `${region.id} (${theme}) readableAccent ${accent} failed WCAG AA`,
        ).toBeGreaterThanOrEqual(4.5);

        expect(
          zoneMin,
          `${region.id} (${theme}) zoneAccent ${zoneAccent} failed WCAG AA`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    },
  );

  it('guarantees ≥ 4.5:1 contrast for base semantic text tokens in light and dark themes', () => {
    // Tokens definidos en src/index.css
    const tokenPairs: Array<[string, string, string]> = [
      ['light --fg on raised', '#1a1715', THEME_SURFACES.light.raised],
      ['light --fg-muted on raised', '#3f3a36', THEME_SURFACES.light.raised],
      ['light --fg-subtle on raised', '#6e665f', THEME_SURFACES.light.raised],
      ['light --fg-subtle on sunken', '#6e665f', THEME_SURFACES.light.sunken],
      ['dark --fg on raised', '#f8fafc', THEME_SURFACES.dark.raised],
      ['dark --fg-muted on raised', '#cbd5e1', THEME_SURFACES.dark.raised],
      ['dark --fg-subtle on raised', '#94a3b8', THEME_SURFACES.dark.raised],
      ['dark --fg-subtle on sunken', '#94a3b8', THEME_SURFACES.dark.sunken],
    ];

    for (const [label, fg, bg] of tokenPairs) {
      expect(contrastRatio(fg, bg), `${label} failed WCAG AA`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
