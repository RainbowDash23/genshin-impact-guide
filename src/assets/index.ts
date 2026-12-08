// ─────────────────────────────────────────────────────────────
//  assets/index.ts
//  Centraliza todos los imports de imágenes optimizadas (WebP).
//  Vite convierte estos paths en URLs con hash al compilar.
//
//  assets/regions/             → emblemas 144×144 WebP
//  assets/backgrounds/         → fondos desktop (≤1920px WebP)
//  assets/backgrounds/mobile/  → fondos ligeros móvil (960px WebP)
// ─────────────────────────────────────────────────────────────
import type { ResolvedTheme } from '../types/theme';

import mondstadtEmblem from './regions/mondstadt.webp';
import liyueEmblem     from './regions/liyue.webp';
import inazumaEmblem   from './regions/inazuma.webp';
import sumeruEmblem    from './regions/sumeru.webp';
import fontaineEmblem  from './regions/fontaine.webp';
import natlanEmblem    from './regions/natlan.webp';

import mondstadtBg from './backgrounds/venti.webp';
import liyueBg     from './backgrounds/zhongli.webp';
import inazumaBg   from './backgrounds/raiden.webp';
import sumeruBg    from './backgrounds/nahida.webp';
import fontaineBg  from './backgrounds/furina.webp';
import natlanBg    from './backgrounds/mavuika.webp';
import citlaliBg   from './backgrounds/citlali.webp';

import mondstadtBgMobile from './backgrounds/mobile/venti.webp';
import liyueBgMobile     from './backgrounds/mobile/zhongli.webp';
import inazumaBgMobile   from './backgrounds/mobile/raiden.webp';
import sumeruBgMobile    from './backgrounds/mobile/nahida.webp';
import fontaineBgMobile  from './backgrounds/mobile/furina.webp';
import natlanBgMobile    from './backgrounds/mobile/mavuika.webp';
import citlaliBgMobile   from './backgrounds/mobile/citlali.webp';

export const EMBLEMS: Record<string, string> = {
  mondstadt: mondstadtEmblem,
  liyue:     liyueEmblem,
  inazuma:   inazumaEmblem,
  sumeru:    sumeruEmblem,
  fontaine:  fontaineEmblem,
  natlan:    natlanEmblem,
};

/** Fondo del tema oscuro (desktop): una imagen por región. */
export const BACKGROUNDS: Record<string, string> = {
  mondstadt: mondstadtBg,
  liyue:     liyueBg,
  inazuma:   inazumaBg,
  sumeru:    sumeruBg,
  fontaine:  fontaineBg,
  natlan:    natlanBg,
};

/** Fondo del tema oscuro (móvil / ahorro de datos): variantes 960px ligeras. */
export const MOBILE_BACKGROUNDS: Record<string, string> = {
  mondstadt: mondstadtBgMobile,
  liyue:     liyueBgMobile,
  inazuma:   inazumaBgMobile,
  sumeru:    sumeruBgMobile,
  fontaine:  fontaineBgMobile,
  natlan:    natlanBgMobile,
};

/** Fondo del tema claro: una sola imagen para todas las regiones. */
export const LIGHT_BACKGROUND = citlaliBg;
export const MOBILE_LIGHT_BACKGROUND = citlaliBgMobile;

/** Selecciona la variante óptima de fondo según tema, región y tamaño de pantalla. */
export function getBackgroundSrc(
  regionId: string,
  theme: ResolvedTheme,
  compact: boolean,
): string {
  if (theme === 'light') {
    return compact ? MOBILE_LIGHT_BACKGROUND : LIGHT_BACKGROUND;
  }
  const map = compact ? MOBILE_BACKGROUNDS : BACKGROUNDS;
  return map[regionId] ?? (compact ? MOBILE_LIGHT_BACKGROUND : LIGHT_BACKGROUND);
}
