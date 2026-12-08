// ─────────────────────────────────────────────────────────────
//  components/layout/Background.tsx
//  Fondo ambiental de doble capa con render inmediato en móvil:
//  - Degradado ambiental instantáneo mientras decodifica el WebP.
//  - Elemento <img> real con fetchPriority="high" y decoding="async".
//  - Variante compacta (960px) en móvil / saveData para fluidez GPU.
//  - Transición compuesta únicamente en GPU (opacity + translateZ).
// ─────────────────────────────────────────────────────────────
import { useEffect, useRef, useState } from 'react';
import {
  getOptimalBackgroundSrc,
  isCompactViewport,
  isImageLoaded,
  preloadImage,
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
  src: string;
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

  const targetSrc = getOptimalBackgroundSrc(regionId, theme, compact);

  const idCounter = useRef(1);
  const targetSrcRef = useRef(targetSrc);
  targetSrcRef.current = targetSrc;
  const lastRenderedSrcRef = useRef(targetSrc);

  const [layers, setLayers] = useState<Layer[]>(() => [
    {
      id: 1,
      src: targetSrc,
      visible: isImageLoaded(targetSrc),
      isPrimary: true,
    },
  ]);

  // Transición suave cuando cambia la región, el tema o el breakpoint
  useEffect(() => {
    let active = true;
    let cleanupTimer: ReturnType<typeof setTimeout> | undefined;

    if (targetSrc === lastRenderedSrcRef.current) {
      return;
    }

    void preloadImage(targetSrc, { priority: 'high' }).then((ok) => {
      if (!active || !ok || targetSrcRef.current !== targetSrc) return;

      lastRenderedSrcRef.current = targetSrc;
      const newLayerId = ++idCounter.current;

      setLayers((prev) => {
        if (prev.length > 0 && prev[prev.length - 1].src === targetSrc) {
          return prev.map((l) => (l.src === targetSrc ? { ...l, visible: true } : l));
        }
        return [
          ...prev.slice(-1),
          { id: newLayerId, src: targetSrc, visible: false, isPrimary: false },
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
  }, [targetSrc]);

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
      {/* Capas de imagen reales con fetchPriority="high" y crossfade compuesto en GPU */}
      {layers.map((layer) => (
        <img
          key={layer.id}
          src={layer.src}
          alt=""
          aria-hidden="true"
          decoding="async"
          fetchPriority={layer.isPrimary ? 'high' : 'auto'}
          onLoad={() => {
            if (!layer.visible) {
              setLayers((prev) =>
                prev.map((l) => (l.id === layer.id ? { ...l, visible: true } : l)),
              );
            }
          }}
          className="absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500 ease-out"
          style={{
            opacity: layer.visible ? 1 : 0,
            willChange: 'opacity',
            transform: 'translateZ(0)',
          }}
        />
      ))}

      {/* Velo del tema: garantiza legibilidad y contraste óptimo */}
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{ background: 'var(--scrim)' }}
      />
    </div>
  );
}
