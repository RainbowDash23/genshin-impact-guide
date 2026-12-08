// ─────────────────────────────────────────────────────────────
//  lib/backgroundPreloader.ts
//  Carga bajo demanda y pre-decodificación GPU para fondos.
//  - Nunca precarga 1.6 MB eagerly al arrancar.
//  - Respeta saveData / conexiones lentas (2g / slow-2g).
//  - Nunca cachea errores de red permanentemente.
//  - Nunca descarga el tema inactivo.
// ─────────────────────────────────────────────────────────────
import { BACKGROUNDS, getBackgroundSrc } from '../assets/index';
import type { ResolvedTheme } from '../types/theme';

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

interface NavigatorWithConnection extends Navigator {
  connection?: NetworkInformationLike;
}

const decodedCache = new Set<string>();
const inFlight = new Map<string, Promise<boolean>>();

const COMPACT_VIEWPORT_QUERY = '(max-width: 768px)';

/** Detecta modo ahorro de datos o conexiones muy lentas. */
export function shouldConserveData(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as NavigatorWithConnection).connection;
  if (!conn) return false;
  if (conn.saveData) return true;
  return conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g';
}

/** Detecta pantallas compactas (móvil/tablet estrecha) donde conviene la variante 960px. */
export function isCompactViewport(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(COMPACT_VIEWPORT_QUERY).matches;
}

/** Devuelve la URL óptima de fondo para el tema, región y dispositivo actual. */
export function getOptimalBackgroundSrc(
  regionId: string,
  theme: ResolvedTheme,
  compact = isCompactViewport() || shouldConserveData(),
): string {
  return getBackgroundSrc(regionId, theme, compact);
}

/**
 * Verifica si una imagen ya está decodificada en memoria.
 */
export function isImageLoaded(src: string): boolean {
  if (!src) return false;
  return decodedCache.has(src);
}

/**
 * Descarga y pre-decodifica una imagen de forma asíncrona.
 * Devuelve `true` si se decodificó correctamente y `false` en caso de error
 * (sin cachear el fallo para permitir reintentos futuros).
 */
export function preloadImage(
  src: string,
  options?: { priority?: 'high' | 'low' },
): Promise<boolean> {
  if (!src) return Promise.resolve(false);
  if (decodedCache.has(src)) return Promise.resolve(true);

  const existing = inFlight.get(src);
  if (existing) return existing;

  const promise = new Promise<boolean>((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(false);
      return;
    }

    const img = new Image();
    img.decoding = 'async';
    if (options?.priority && 'fetchPriority' in img) {
      (img as HTMLImageElement & { fetchPriority: string }).fetchPriority = options.priority;
    }

    const markSuccess = () => {
      decodedCache.add(src);
      inFlight.delete(src);
      resolve(true);
    };

    const markFailure = () => {
      inFlight.delete(src);
      resolve(false);
    };

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(markSuccess).catch(() => {
          if (img.naturalWidth > 0) markSuccess();
          else markFailure();
        });
      } else if (img.naturalWidth > 0) {
        markSuccess();
      } else {
        markFailure();
      }
    };

    img.onerror = markFailure;
    img.src = src;

    if (img.complete && img.naturalWidth > 0) {
      if (typeof img.decode === 'function') {
        img.decode().then(markSuccess).catch(markSuccess);
      } else {
        markSuccess();
      }
    }
  });

  inFlight.set(src, promise);
  return promise;
}

/**
 * Precarga bajo demanda (hover/focus) solo el fondo del tema activo.
 * En tema claro no descarga nada porque todas las regiones comparten un solo fondo.
 */
export function preloadRegionBackground(regionId: string, theme: ResolvedTheme = 'dark'): void {
  if (theme !== 'dark' || shouldConserveData()) return;
  const src = getOptimalBackgroundSrc(regionId, theme);
  if (src) {
    void preloadImage(src, { priority: 'low' });
  }
}

/**
 * Precarga gradualmente en idle los demás fondos del tema oscuro en escritorio,
 * sin bloquear el arranque, sin descargar el tema inactivo y sin gastar datos en móvil/saveData.
 */
export function scheduleIdleRegionPreload(
  activeRegionId: string,
  theme: ResolvedTheme,
): () => void {
  if (typeof window === 'undefined') return () => {};
  if (theme !== 'dark' || shouldConserveData() || isCompactViewport()) {
    return () => {};
  }

  let cancelled = false;
  const remaining = Object.keys(BACKGROUNDS).filter((id) => id !== activeRegionId);
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  let idleId: number | undefined;

  const loadNext = (index: number) => {
    if (cancelled || index >= remaining.length) return;
    const src = getOptimalBackgroundSrc(remaining[index], 'dark', false);
    void preloadImage(src, { priority: 'low' }).finally(() => {
      if (cancelled) return;
      timeoutId = setTimeout(() => loadNext(index + 1), 350);
    });
  };

  const start = () => {
    if (!cancelled) loadNext(0);
  };

  if ('requestIdleCallback' in window) {
    idleId = window.requestIdleCallback(start, { timeout: 2500 });
  } else {
    timeoutId = setTimeout(start, 1500);
  }

  return () => {
    cancelled = true;
    if (timeoutId !== undefined) clearTimeout(timeoutId);
    if (idleId !== undefined && 'cancelIdleCallback' in window) {
      window.cancelIdleCallback(idleId);
    }
  };
}
