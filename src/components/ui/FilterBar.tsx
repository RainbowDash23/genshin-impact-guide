// ─────────────────────────────────────────────────────────────
//  components/ui/FilterBar.tsx
//  Consola única de búsqueda (región actual o global multi-región),
//  filtro de estado y barra única de sub-zonas con accesibilidad WCAG AA.
// ─────────────────────────────────────────────────────────────
import {
  Search,
  X,
  SlidersHorizontal,
  CheckCircle2,
  Clock,
  Layers,
  Globe,
  MapPin,
} from 'lucide-react';
import { MAX_SEARCH_QUERY_LENGTH, type SearchScope } from '../../lib/urlState';

export type StatusFilter = 'all' | 'pending' | 'completed';

interface FilterBarProps {
  search: string;
  zone: string;
  zones: string[];
  regionName: string;
  scope: SearchScope;
  color: string;
  zoneAccent: string;
  visible: number;
  total: number;
  onSearch: (v: string) => void;
  onZone: (v: string) => void;
  onScopeChange: (scope: SearchScope) => void;
  onReset: () => void;
  statusFilter?: StatusFilter;
  onStatusFilter?: (status: StatusFilter) => void;
}

export function FilterBar({
  search,
  zone,
  zones,
  regionName,
  scope,
  color,
  zoneAccent,
  visible,
  total,
  onSearch,
  onZone,
  onScopeChange,
  onReset,
  statusFilter = 'all',
  onStatusFilter,
}: FilterBarProps) {
  const hasFilter = search !== '' || zone !== 'all' || statusFilter !== 'all';

  return (
    <section aria-label="Búsqueda y filtros de misiones" className="space-y-4 mb-10">
      {/* Barra superior de controles: Buscador + Alcance + Estado + Contador */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        {/* Buscador accesible con normalización en español */}
        <div className="relative flex-1 min-w-0">
          <label htmlFor="quest-search-input" className="sr-only">
            {scope === 'all'
              ? 'Buscar misiones en todas las regiones de Teyvat'
              : `Buscar misiones en ${regionName}`}
          </label>
          <Search
            size={16}
            aria-hidden="true"
            className="absolute left-4 top-1/2 -translate-y-1/2 text-fg-subtle pointer-events-none transition-colors"
          />
          <input
            id="quest-search-input"
            type="search"
            value={search}
            maxLength={MAX_SEARCH_QUERY_LENGTH}
            onChange={(e) => onSearch(e.target.value)}
            placeholder={
              scope === 'all'
                ? 'Buscar en las 6 regiones (título, zona, requisitos o guía)...'
                : `Buscar en ${regionName} (título, zona, requisitos o guía)...`
            }
            className="w-full min-h-[46px] bg-surface-raised/95 md:bg-surface-raised/85 md:backdrop-blur-md border border-border-subtle
                       text-fg placeholder:text-fg-subtle/85
                       rounded-2xl pl-11 pr-11 py-3 text-sm transition-all duration-200
                       shadow-sm hover:border-border-subtle/80
                       focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg/60"
            style={{
              borderColor: search ? color + '80' : undefined,
            }}
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearch('')}
              aria-label="Borrar búsqueda"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 min-h-[34px] min-w-[34px] flex items-center justify-center rounded-full text-fg-subtle hover:text-fg hover:bg-surface-sunken transition-colors cursor-pointer"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Controles agrupados: Alcance + Estado + Contador */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Selector de alcance: Región actual vs Todas las regiones */}
          <div
            role="group"
            aria-label="Alcance de búsqueda"
            className="flex items-center gap-1 p-1 rounded-2xl border border-border-subtle bg-surface-raised/95 md:bg-surface-raised/75 md:backdrop-blur-md"
          >
            <button
              type="button"
              onClick={() => onScopeChange('region')}
              aria-pressed={scope === 'region'}
              className={`min-h-[36px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                scope === 'region'
                  ? 'bg-surface shadow-sm text-fg'
                  : 'text-fg-subtle hover:text-fg'
              }`}
            >
              <MapPin size={13} aria-hidden="true" style={scope === 'region' ? { color } : undefined} />
              <span>{regionName}</span>
            </button>
            <button
              type="button"
              onClick={() => onScopeChange('all')}
              aria-pressed={scope === 'all'}
              className={`min-h-[36px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                scope === 'all'
                  ? 'bg-surface shadow-sm text-fg'
                  : 'text-fg-subtle hover:text-fg'
              }`}
            >
              <Globe size={13} aria-hidden="true" style={scope === 'all' ? { color } : undefined} />
              <span>Todas las regiones</span>
            </button>
          </div>

          {/* Pestañas de estado rápido (Todas / Pendientes / Completadas) */}
          {onStatusFilter && (
            <div
              role="group"
              aria-label="Filtro por estado de misión"
              className="flex items-center gap-1 p-1 rounded-2xl border border-border-subtle bg-surface-raised/95 md:bg-surface-raised/75 md:backdrop-blur-md"
            >
              <button
                type="button"
                onClick={() => onStatusFilter('all')}
                aria-pressed={statusFilter === 'all'}
                className={`min-h-[36px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  statusFilter === 'all'
                    ? 'bg-surface shadow-sm text-fg'
                    : 'text-fg-subtle hover:text-fg'
                }`}
              >
                <Layers size={13} aria-hidden="true" />
                Todas
              </button>

              <button
                type="button"
                onClick={() => onStatusFilter('pending')}
                aria-pressed={statusFilter === 'pending'}
                className={`min-h-[36px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  statusFilter === 'pending'
                    ? 'bg-surface shadow-sm text-fg'
                    : 'text-fg-subtle hover:text-fg'
                }`}
              >
                <Clock size={13} aria-hidden="true" />
                Pendientes
              </button>

              <button
                type="button"
                onClick={() => onStatusFilter('completed')}
                aria-pressed={statusFilter === 'completed'}
                className={`min-h-[36px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  statusFilter === 'completed'
                    ? 'bg-surface shadow-sm text-fg'
                    : 'text-fg-subtle hover:text-fg'
                }`}
              >
                <CheckCircle2
                  size={13}
                  aria-hidden="true"
                  style={statusFilter === 'completed' ? { color } : undefined}
                />
                Completadas
              </button>
            </div>
          )}

          {/* Indicador de conteo accesible y botón de reseteo */}
          <div className="flex items-center gap-2 ml-auto lg:ml-0">
            <div
              role="status"
              aria-live="polite"
              aria-atomic="true"
              className="min-h-[44px] flex items-center gap-1.5 text-xs font-semibold text-fg-muted bg-surface-raised/95 md:bg-surface-raised/80 md:backdrop-blur-md border border-border-subtle px-4 py-2.5 rounded-2xl whitespace-nowrap shadow-sm"
            >
              <span className="text-fg font-black">{visible}</span> de {total} misiones
            </div>

            {hasFilter && (
              <button
                type="button"
                onClick={onReset}
                aria-label="Limpiar todos los filtros"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl bg-surface-raised/95 md:bg-surface-raised/80 md:backdrop-blur-md border border-border-subtle
                           text-fg-subtle hover:text-fg hover:border-border-subtle/80 transition-all shadow-sm cursor-pointer"
                title="Limpiar todos los filtros"
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Barra única y cohesiva de sub-zonas (o aviso de búsqueda global multi-región) */}
      {scope === 'region' ? (
        <div
          role="group"
          aria-label={`Filtrar por sub-zona de ${regionName}`}
          className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none"
        >
          <span className="text-xs font-bold uppercase tracking-wider text-fg-subtle flex items-center gap-1 mr-1 flex-shrink-0">
            <SlidersHorizontal size={12} aria-hidden="true" />
            Sub-zona:
          </span>

          {['all', ...zones].map((z) => {
            const isActive = zone === z;
            return (
              <button
                key={z}
                type="button"
                onClick={() => onZone(z)}
                aria-pressed={isActive}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all duration-200 flex-shrink-0 cursor-pointer ${
                  isActive
                    ? 'shadow-sm font-bold'
                    : 'border-border-subtle text-fg-subtle hover:text-fg hover:border-border-subtle/80 bg-surface-raised/65'
                }`}
                style={
                  isActive
                    ? {
                        backgroundColor: color + '22',
                        borderColor: color + '80',
                        color: zoneAccent,
                      }
                    : undefined
                }
              >
                {z === 'all' ? 'Todas las zonas' : z}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl border border-border-subtle bg-surface-raised/85 text-xs text-fg-muted">
          <span className="flex items-center gap-2">
            <Globe size={14} aria-hidden="true" style={{ color }} />
            <span>
              Mostrando resultados combinados de las <strong className="text-fg">6 regiones</strong> de Teyvat.
            </span>
          </span>
          <button
            type="button"
            onClick={() => onScopeChange('region')}
            className="font-bold underline underline-offset-4 hover:text-fg cursor-pointer"
            style={{ color }}
          >
            Volver solo a {regionName}
          </button>
        </div>
      )}
    </section>
  );
}
