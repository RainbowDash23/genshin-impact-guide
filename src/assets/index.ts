// ─────────────────────────────────────────────────────────────
//  assets/index.ts
//  Centraliza todos los imports de imágenes optimizadas (AVIF + WebP).
//  Vite convierte estos paths en URLs con hash al compilar.
//
//  assets/regions/             → emblemas 144×144 WebP
//  assets/backgrounds/         → fondos desktop 1600px (AVIF + WebP fallback)
//  assets/backgrounds/mobile/  → fondos ligeros móvil 800px (AVIF + WebP fallback)
// ─────────────────────────────────────────────────────────────
import type { ResolvedTheme } from '../types/theme';

import mondstadtEmblem from './regions/mondstadt.webp';
import liyueEmblem     from './regions/liyue.webp';
import inazumaEmblem   from './regions/inazuma.webp';
import sumeruEmblem    from './regions/sumeru.webp';
import fontaineEmblem  from './regions/fontaine.webp';
import natlanEmblem    from './regions/natlan.webp';

import mondstadtBgAvif from './backgrounds/venti.avif';
import liyueBgAvif     from './backgrounds/zhongli.avif';
import inazumaBgAvif   from './backgrounds/raiden.avif';
import sumeruBgAvif    from './backgrounds/nahida.avif';
import fontaineBgAvif  from './backgrounds/furina.avif';
import natlanBgAvif    from './backgrounds/mavuika.avif';
import citlaliBgAvif   from './backgrounds/citlali.avif';

import mondstadtBgWebp from './backgrounds/venti.webp';
import liyueBgWebp     from './backgrounds/zhongli.webp';
import inazumaBgWebp   from './backgrounds/raiden.webp';
import sumeruBgWebp    from './backgrounds/nahida.webp';
import fontaineBgWebp  from './backgrounds/furina.webp';
import natlanBgWebp    from './backgrounds/mavuika.webp';
import citlaliBgWebp   from './backgrounds/citlali.webp';

import mondstadtBgMobileAvif from './backgrounds/mobile/venti.avif';
import liyueBgMobileAvif     from './backgrounds/mobile/zhongli.avif';
import inazumaBgMobileAvif   from './backgrounds/mobile/raiden.avif';
import sumeruBgMobileAvif    from './backgrounds/mobile/nahida.avif';
import fontaineBgMobileAvif  from './backgrounds/mobile/furina.avif';
import natlanBgMobileAvif    from './backgrounds/mobile/mavuika.avif';
import citlaliBgMobileAvif   from './backgrounds/mobile/citlali.avif';

import mondstadtBgMobileWebp from './backgrounds/mobile/venti.webp';
import liyueBgMobileWebp     from './backgrounds/mobile/zhongli.webp';
import inazumaBgMobileWebp   from './backgrounds/mobile/raiden.webp';
import sumeruBgMobileWebp    from './backgrounds/mobile/nahida.webp';
import fontaineBgMobileWebp  from './backgrounds/mobile/furina.webp';
import natlanBgMobileWebp    from './backgrounds/mobile/mavuika.webp';
import citlaliBgMobileWebp   from './backgrounds/mobile/citlali.webp';

export type BackgroundFormat = 'avif' | 'webp';

export interface BackgroundAsset {
  avif: string;
  webp: string;
  mobileAvif: string;
  mobileWebp: string;
}

export const EMBLEMS: Record<string, string> = {
  mondstadt: mondstadtEmblem,
  liyue:     liyueEmblem,
  inazuma:   inazumaEmblem,
  sumeru:    sumeruEmblem,
  fontaine:  fontaineEmblem,
  natlan:    natlanEmblem,
};

export const BACKGROUND_ASSETS: Record<string, BackgroundAsset> = {
  mondstadt: {
    avif: mondstadtBgAvif,
    webp: mondstadtBgWebp,
    mobileAvif: mondstadtBgMobileAvif,
    mobileWebp: mondstadtBgMobileWebp,
  },
  liyue: {
    avif: liyueBgAvif,
    webp: liyueBgWebp,
    mobileAvif: liyueBgMobileAvif,
    mobileWebp: liyueBgMobileWebp,
  },
  inazuma: {
    avif: inazumaBgAvif,
    webp: inazumaBgWebp,
    mobileAvif: inazumaBgMobileAvif,
    mobileWebp: inazumaBgMobileWebp,
  },
  sumeru: {
    avif: sumeruBgAvif,
    webp: sumeruBgWebp,
    mobileAvif: sumeruBgMobileAvif,
    mobileWebp: sumeruBgMobileWebp,
  },
  fontaine: {
    avif: fontaineBgAvif,
    webp: fontaineBgWebp,
    mobileAvif: fontaineBgMobileAvif,
    mobileWebp: fontaineBgMobileWebp,
  },
  natlan: {
    avif: natlanBgAvif,
    webp: natlanBgWebp,
    mobileAvif: natlanBgMobileAvif,
    mobileWebp: natlanBgMobileWebp,
  },
};

/** Fondo del tema claro: una sola imagen para todas las regiones. */
export const LIGHT_BACKGROUND_ASSET: BackgroundAsset = {
  avif: citlaliBgAvif,
  webp: citlaliBgWebp,
  mobileAvif: citlaliBgMobileAvif,
  mobileWebp: citlaliBgMobileWebp,
};

/** Devuelve el paquete completo (AVIF + WebP, desktop + móvil) para `<picture>`. */
export function getBackgroundAsset(
  regionId: string,
  theme: ResolvedTheme,
): BackgroundAsset {
  if (theme === 'light') {
    return LIGHT_BACKGROUND_ASSET;
  }
  return BACKGROUND_ASSETS[regionId] ?? LIGHT_BACKGROUND_ASSET;
}

/** Selecciona la URL concreta de fondo según tema, región, viewport y formato. */
export function getBackgroundSrc(
  regionId: string,
  theme: ResolvedTheme,
  compact: boolean,
  format: BackgroundFormat = 'avif',
): string {
  const asset = getBackgroundAsset(regionId, theme);
  if (format === 'avif') {
    return compact ? asset.mobileAvif : asset.avif;
  }
  return compact ? asset.mobileWebp : asset.webp;
}
