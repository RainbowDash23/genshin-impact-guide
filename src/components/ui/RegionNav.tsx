// ─────────────────────────────────────────────────────────────
//  components/ui/RegionNav.tsx
//  Navegador entre las regiones de Teyvat con emblemas ligeros,
//  progreso por nación, precarga bajo demanda y foco accesible.
// ─────────────────────────────────────────────────────────────
import type { Region } from '../../types/quest';
import type { ResolvedTheme } from '../../types/theme';
import type { SearchScope } from '../../lib/urlState';
import { preloadRegionBackground } from '../../lib/backgroundPreloader';

interface RegionNavProps {
  regions: Region[];
  activeId: string;
  scope: SearchScope;
  theme: ResolvedTheme;
  completedByRegion: Record<string, number>;
  accents: Record<string, string>;
  onSelect: (id: string) => void;
}

export function RegionNav({
  regions,
  activeId,
  scope,
  theme,
  completedByRegion,
  accents,
  onSelect,
}: RegionNavProps) {
  return (
    <div className="relative mb-10">
      <nav
        aria-label="Selección de naciones de Teyvat"
        className="flex items-center gap-3 overflow-x-auto py-2 px-1 scrollbar-none"
      >
        {regions.map((r) => {
          const isActive = scope === 'region' && r.id === activeId;
          const done = completedByRegion[r.id] ?? 0;
          const total = r.quests.length;
          const pct = total > 0 ? Math.round((done / total) * 100) : 0;
          const accent = accents[r.id] ?? r.color;

          return (
            <button
              key={r.id}
              type="button"
              onClick={() => onSelect(r.id)}
              onPointerEnter={() => preloadRegionBackground(r.id, theme)}
              onFocus={() => preloadRegionBackground(r.id, theme)}
              aria-current={isActive ? 'true' : undefined}
              className={`group relative flex items-center gap-3 px-4 sm:px-5 py-3 rounded-2xl border text-sm
                         transition-all duration-300 flex-shrink-0 cursor-pointer text-left
                         focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg/70
                         ${
                           isActive
                             ? 'shadow-lg scale-[1.02] bg-surface-raised/95 md:bg-surface-raised md:backdrop-blur-md'
                             : 'bg-surface-raised/85 md:bg-surface-raised/60 hover:bg-surface-raised/95 border-border-subtle hover:border-border-subtle/80 hover:-translate-y-0.5'
                         }`}
              style={
                isActive
                  ? {
                      borderColor: accent + '80',
                      boxShadow: `0 8px 24px -6px ${accent}33`,
                    }
                  : undefined
              }
            >
              {/* Medallón heráldico limpio sin drop-shadow rectangular */}
              <div
                className="relative w-9 h-9 rounded-xl overflow-hidden flex items-center justify-center flex-shrink-0 bg-[#0d1018] p-1 border transition-transform duration-300 group-hover:scale-105"
                style={{
                  borderColor: isActive ? accent + '90' : 'rgb(255 255 255 / 0.14)',
                  boxShadow: isActive ? `0 0 12px -2px ${accent}55` : undefined,
                }}
              >
                <img
                  src={r.emblem}
                  alt=""
                  aria-hidden="true"
                  width={28}
                  height={28}
                  loading="lazy"
                  decoding="async"
                  className="w-7 h-7 object-contain flex-shrink-0 transition-opacity duration-300"
                  style={{ opacity: isActive ? 1 : 0.88 }}
                />
              </div>

              {/* Nombre y progreso */}
              <div className="flex flex-col min-w-0 pr-1">
                <span
                  className={`font-bold tracking-tight text-sm transition-colors ${
                    isActive ? 'text-fg' : 'text-fg-muted group-hover:text-fg'
                  }`}
                >
                  {r.name}
                </span>

                <div className="flex items-center gap-1.5 text-[11px] text-fg-subtle">
                  <span>
                    {done}/{total} misiones
                  </span>
                  {done > 0 && (
                    <span
                      className="font-semibold text-[10px] px-1 rounded"
                      style={{
                        backgroundColor: accent + '18',
                        color: accent,
                      }}
                    >
                      {pct}%
                    </span>
                  )}
                </div>
              </div>

              {/* Barra inferior activa */}
              {isActive && (
                <div
                  aria-hidden="true"
                  className="absolute bottom-0 left-4 right-4 h-0.5 rounded-full"
                  style={{
                    backgroundColor: accent,
                    boxShadow: `0 0 8px ${accent}`,
                  }}
                />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
