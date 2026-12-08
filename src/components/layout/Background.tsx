// ─────────────────────────────────────────────────────────────
//  components/layout/Background.tsx
//  Fondo ambiental de doble capa con render inmediato en móvil:
//  - Degradado ambiental instantáneo mientras decodifica la imagen.
//  - <picture> con AVIF prioritario + fallback WebP y variantes
//    compactas (800px) en móvil / saveData para fluidez GPU.
//  - Transición compuesta únicamente en GPU (opacity + translateZ).
// ─────────────────────────────────────────────────────────────
import { useEffect, useRef, useState } from 'react';
import { getBackgroundAsset, type BackgroundAsset } from '../../assets/index';
import {
  isCompactViewport,
  isImageLoaded,
  markImageLoaded,
  preloadOptimalBackground,
  scheduleIdleRegionPreload,
  shouldConserveData,
} from '../../lib/backgroundPreloader';
import type { ResolvedTheme } from '../../types/theme';

interface BackgroundProps {
  regionId: string;
  theme: ResolvedTheme;
}

interface Layer {
  id: number;
  key: string;
  asset: BackgroundAsset;
  compact: boolean;
  visible: boolean;
  isPrimary: boolean;
}

const REGION_GLOW: Record<string, string> = {
  mondstadt: '94 234 212',
  liyue:     '251 191 36',
  inazuma:   '167 139 250',
  sumeru:    '74 222 128',
  fontaine:  '56 189 248',
  natlan:    '249 115 22',
};

function getAmbientGradient(regionId: string, theme: ResolvedTheme): string {
  const glow = REGION_GLOW[regionId] ?? REGION_GLOW.mondstadt;
  if (theme === 'light') {
    return `radial-gradient(ellipse 85% 60% at 50% 0%, rgb(${glow} / 0.16), transparent 70%), linear-gradient(180deg, #f7f4ed 0%, #ede6d8 100%)`;
  }
  return `radial-gradient(ellipse 85% 60% at 50% 0%, rgb(${glow} / 0.22), transparent 70%), linear-gradient(180deg, #0b101d 0%, #060911 100%)`;
}

function getLayerKey(asset: BackgroundAsset, compact: boolean): string {
  return `${compact ? 'm' : 'd'}:${asset.avif}`;
}

export function Background({ regionId, theme }: BackgroundProps) {
  const [compact, setCompact] = useState<boolean>(
    () => isCompactViewport() || shouldConserveData(),
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 768px)');
    const update = () => setCompact(mq.matches || shouldConserveData());
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const targetAsset = getBackgroundAsset(regionId, theme);
  const targetKey = getLayerKey(targetAsset, compact);

  const idCounter = useRef(1);
  const targetKeyRef = useRef(targetKey);
  const lastRenderedKeyRef = useRef(targetKey);

  const [layers, setLayers] = useState<Layer[]>(() => [
    {
      id: 1,
      key: targetKey,
      asset: targetAsset,
      compact,
      visible:
        isImageLoaded(compact ? targetAsset.mobileAvif : targetAsset.avif) ||
        isImageLoaded(compact ? targetAsset.mobileWebp : targetAsset.webp),
      isPrimary: true,
    },
  ]);

  // Transición suave cuando cambia la región, el tema o el breakpoint
  useEffect(() => {
    targetKeyRef.current = targetKey;
    let active = true;
    let cleanupTimer: ReturnType<typeof setTimeout> | undefined;

    if (targetKey === lastRenderedKeyRef.current) {
      return;
    }

    void preloadOptimalBackground(regionId, theme, compact, 'high').then((ok) => {
      if (!active || !ok || targetKeyRef.current !== targetKey) return;

      lastRenderedKeyRef.current = targetKey;
      const newLayerId = ++idCounter.current;

      setLayers((prev) => {
        if (prev.length > 0 && prev[prev.length - 1].key === targetKey) {
          return prev.map((l) => (l.key === targetKey ? { ...l, visible: true } : l));
        }
        return [
          ...prev.slice(-1),
          {
            id: newLayerId,
            key: targetKey,
            asset: targetAsset,
            compact,
            visible: false,
            isPrimary: false,
          },
        ];
      });

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (!active) return;
          setLayers((prev) =>
            prev.map((layer) =>
              layer.id === newLayerId ? { ...layer, visible: true } : layer,
            ),
          );
        });
      });

      cleanupTimer = setTimeout(() => {
        if (!active) return;
        setLayers((prev) => {
          const idx = prev.findIndex((layer) => layer.id === newLayerId);
          return idx <= 0 ? prev : prev.slice(idx);
        });
      }, 600);
    });

    return () => {
      active = false;
      if (cleanupTimer) clearTimeout(cleanupTimer);
    };
  }, [regionId, theme, compact, targetAsset, targetKey]);

  // Precarga en idle solo del tema oscuro en escritorio (nunca bloquea móvil ni tema inactivo)
  useEffect(() => {
    return scheduleIdleRegionPreload(regionId, theme);
  }, [regionId, theme]);

  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none"
      style={{
        background: getAmbientGradient(regionId, theme),
        contain: 'strict',
      }}
      aria-hidden="true"
    >
      {/* Capas <picture> (AVIF + fallback WebP) con crossfade compuesto en GPU */}
      {layers.map((layer) => (
        <picture key={layer.id} className="absolute inset-0 block w-full h-full">
          <source
            type="image/avif"
            srcSet={
              layer.compact
                ? layer.asset.mobileAvif
                : `${layer.asset.mobileAvif} 800w, ${layer.asset.avif} 1600w`
            }
            sizes="100vw"
          />
          <source
            type="image/webp"
            srcSet={
              layer.compact
                ? layer.asset.mobileWebp
                : `${layer.asset.mobileWebp} 800w, ${layer.asset.webp} 1600w`
            }
            sizes="100vw"
          />
          <img
            src={layer.compact ? layer.asset.mobileWebp : layer.asset.webp}
            alt=""
            aria-hidden="true"
            decoding="async"
            fetchPriority={layer.isPrimary ? 'high' : 'auto'}
            onLoad={(e) => {
              markImageLoaded(e.currentTarget.currentSrc || e.currentTarget.src);
              if (!layer.visible) {
                setLayers((prev) =>
                  prev.map((l) => (l.id === layer.id ? { ...l, visible: true } : l)),
                );
              }
            }}
            className="w-full h-full object-cover object-center transition-opacity duration-500 ease-out"
            style={{
              opacity: layer.visible ? 1 : 0,
              willChange: 'opacity',
              transform: 'translateZ(0)',
            }}
          />
        </picture>
      ))}

      {/* Velo del tema: garantiza legibilidad y contraste óptimo */}
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{ background: 'var(--scrim)' }}
      />
    </div>
  );
}
