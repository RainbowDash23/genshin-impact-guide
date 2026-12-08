// ─────────────────────────────────────────────────────────────
//  App.tsx — Componente raíz
//  Orquesta la navegación entre las 6 naciones disponibles de Teyvat,
//  búsqueda en español (por región o global multi-región), deep-linking
//  en URL con popstate, persistencia desacoplada y respaldo en JSON.
// ─────────────────────────────────────────────────────────────
import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { ALL_REGIONS } from './data/regions/index';
import { Header } from './components/layout/Header';
import { HeroSection } from './components/layout/HeroSection';
import { Footer } from './components/layout/Footer';
import { Background } from './components/layout/Background';
import { RegionNav } from './components/ui/RegionNav';
import { RegionShowcase } from './components/ui/RegionShowcase';
import { FilterBar, type StatusFilter } from './components/ui/FilterBar';
import { ThemeToggle } from './components/ui/ThemeToggle';
import { ProgressBackupControls } from './components/ui/ProgressBackupControls';
import { QuestCard } from './components/quest/QuestCard';
import { QuestModal } from './components/quest/QuestModal';
import { useQuestFilter, type FilterableQuest } from './hooks/useQuestFilter';
import { useQuestProgress } from './hooks/useQuestProgress';
import { useTheme } from './hooks/useTheme';
import { useProgressivePagination } from './hooks/useProgressivePagination';
import { readableAccent } from './lib/color';
import {
  parseUrlState,
  syncUrlState,
  type SearchScope,
  type UrlAppState,
} from './lib/urlState';
import type { Quest } from './types/quest';
import { SearchX, ChevronDown, Undo2, X } from 'lucide-react';

interface ScopedQuest extends FilterableQuest {
  regionId: string;
  regionName: string;
}

const DEFAULT_REGION_ID = ALL_REGIONS[0].id;

const ALL_SCOPED_QUESTS: ScopedQuest[] = ALL_REGIONS.flatMap((r) =>
  r.quests.map((q) => ({
    ...q,
    regionId: r.id,
    regionName: r.name,
  })),
);

const QUEST_LOOKUP = new Map<number, ScopedQuest>(
  ALL_SCOPED_QUESTS.map((q) => [q.id, q]),
);

const VALID_QUEST_IDS: ReadonlySet<number> = new Set(QUEST_LOOKUP.keys());

function getInitialUrlState(): UrlAppState {
  const search = typeof window !== 'undefined' ? window.location.search : '';
  return parseUrlState(search, ALL_REGIONS);
}

export default function App() {
  const initialUrlRef = useRef<UrlAppState | null>(null);
  if (initialUrlRef.current === null) {
    initialUrlRef.current = getInitialUrlState();
  }
  const initialUrl = initialUrlRef.current;

  const [activeId, setActiveId] = useState<string>(initialUrl.regionId);
  const [scope, setScope] = useState<SearchScope>(initialUrl.scope);
  const [selectedQuestId, setSelectedQuestId] = useState<number | null>(initialUrl.questId);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(initialUrl.status);
  const [undoState, setUndoState] = useState<{ regionName: string; ids: number[] } | null>(null);

  const historyModeRef = useRef<'push' | 'replace' | 'skip'>('skip');

  const { completed, toggle, isCompleted, resetRegion, restoreIds, replaceAll } =
    useQuestProgress();
  const { mode, resolved, setMode } = useTheme();

  useEffect(() => {
    if (!undoState) return;
    const timer = window.setTimeout(() => setUndoState(null), 8000);
    return () => window.clearTimeout(timer);
  }, [undoState]);

  const region = ALL_REGIONS.find((r) => r.id === activeId) ?? ALL_REGIONS[0];

  const scopedQuests = useMemo<ScopedQuest[]>(() => {
    if (scope === 'all') return ALL_SCOPED_QUESTS;
    return region.quests.map((q) => ({
      ...q,
      regionId: region.id,
      regionName: region.name,
    }));
  }, [scope, region]);

  const { search, zone, filtered, setSearch, setZone, reset } = useQuestFilter(
    scopedQuests,
    {
      initialSearch: initialUrl.q,
      initialZone: initialUrl.zone,
    },
  );

  // Sincronización de estado navegable con la URL (pushState / replaceState)
  useEffect(() => {
    if (historyModeRef.current === 'skip') {
      historyModeRef.current = 'replace';
      return;
    }

    const syncMode = historyModeRef.current;
    historyModeRef.current = 'replace';

    syncUrlState(
      {
        regionId: activeId,
        scope,
        questId: selectedQuestId,
        status: statusFilter,
        zone: scope === 'region' ? zone : 'all',
        q: search,
      },
      DEFAULT_REGION_ID,
      syncMode,
    );
  }, [activeId, scope, selectedQuestId, statusFilter, zone, search]);

  // Escucha Atrás / Adelante del navegador (popstate)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const next = parseUrlState(window.location.search, ALL_REGIONS);
      historyModeRef.current = 'skip';
      setActiveId(next.regionId);
      setScope(next.scope);
      setSelectedQuestId(next.questId);
      setStatusFilter(next.status);
      setSearch(next.q);
      setZone(next.zone);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [setSearch, setZone]);

  // Filtro adicional por estado de misión (Todas / Pendientes / Completadas)
  const statusFiltered = useMemo(() => {
    if (statusFilter === 'pending') {
      return filtered.filter((q) => !isCompleted(q.id));
    }
    if (statusFilter === 'completed') {
      return filtered.filter((q) => isCompleted(q.id));
    }
    return filtered;
  }, [filtered, statusFilter, isCompleted]);

  // Carga progresiva responsiva (12 en móvil/tablet, 18 en desktop)
  const { visibleCount, hasMore, remainingCount, loadMore, resetPagination } =
    useProgressivePagination({
      totalItems: statusFiltered.length,
      resetDependencies: [activeId, scope, search, zone, statusFilter],
    });

  const visibleQuests = useMemo(
    () => statusFiltered.slice(0, visibleCount),
    [statusFiltered, visibleCount],
  );

  // Acentos legibles WCAG AA (≥ 4.5:1) para cada región según el tema activo
  const accents = useMemo(
    () => Object.fromEntries(ALL_REGIONS.map((r) => [r.id, readableAccent(r.color, resolved)])),
    [resolved],
  );
  const accent = accents[region.id] ?? readableAccent(region.color, resolved);
  const zoneAccent = useMemo(
    () => readableAccent(region.accentColor, resolved),
    [region.accentColor, resolved],
  );

  // Estadísticas globales de Teyvat
  const globalStats = useMemo(() => {
    const total = ALL_SCOPED_QUESTS.length;
    const done = ALL_SCOPED_QUESTS.filter((q) => isCompleted(q.id)).length;
    return { total, done };
  }, [isCompleted]);

  // Estadísticas por región individual
  const completedByRegion = useMemo(() => {
    return Object.fromEntries(
      ALL_REGIONS.map((r) => [r.id, r.quests.filter((q) => isCompleted(q.id)).length]),
    );
  }, [isCompleted]);

  const regionDone = completedByRegion[activeId] ?? 0;

  const selectedQuest = selectedQuestId !== null ? QUEST_LOOKUP.get(selectedQuestId) ?? null : null;
  const modalAccent = selectedQuest
    ? accents[selectedQuest.regionId] ?? accent
    : accent;
  const modalRegionName = selectedQuest ? selectedQuest.regionName : region.name;

  const handleRegionChange = useCallback(
    (id: string) => {
      historyModeRef.current = 'push';
      setActiveId(id);
      setScope('region');
      reset();
      setStatusFilter('all');
    },
    [reset],
  );

  const handleScopeChange = useCallback(
    (nextScope: SearchScope) => {
      if (nextScope === scope) return;
      historyModeRef.current = 'push';
      setScope(nextScope);
      if (nextScope === 'all') {
        setZone('all');
      }
    },
    [scope, setZone],
  );

  const handleSearchChange = useCallback(
    (value: string) => {
      historyModeRef.current = 'replace';
      setSearch(value);
    },
    [setSearch],
  );

  const handleZoneChange = useCallback(
    (value: string) => {
      historyModeRef.current = 'replace';
      setZone(value);
    },
    [setZone],
  );

  const handleStatusChange = useCallback((status: StatusFilter) => {
    historyModeRef.current = 'replace';
    setStatusFilter(status);
  }, []);

  const handleResetAll = useCallback(() => {
    historyModeRef.current = 'replace';
    reset();
    setStatusFilter('all');
    resetPagination();
  }, [reset, resetPagination]);

  const handleOpenQuest = useCallback((quest: Quest) => {
    historyModeRef.current = 'push';
    setSelectedQuestId(quest.id);
  }, []);

  const handleCloseModal = useCallback(() => {
    historyModeRef.current = 'push';
    setSelectedQuestId(null);
  }, []);

  const handleResetRegion = useCallback(() => {
    const removedIds = region.quests
      .filter((q) => isCompleted(q.id))
      .map((q) => q.id);
    resetRegion(region.quests.map((q) => q.id));
    resetPagination();
    if (removedIds.length > 0) {
      setUndoState({ regionName: region.name, ids: removedIds });
    }
  }, [region, isCompleted, resetRegion, resetPagination]);

  const completedIdList = useMemo(() => [...completed], [completed]);

  return (
    <div className="min-h-screen text-fg flex flex-col selection:bg-fg selection:text-surface">
      {/* Sistema de fondo ultra-optimizado (<picture> AVIF + WebP, crossfade GPU) */}
      <Background regionId={activeId} theme={resolved} />

      {/* Header fijo con marca, progreso global y selector de tema */}
      <Header
        completedCount={globalStats.done}
        totalCount={globalStats.total}
        accentColor={accent}
      >
        <ThemeToggle mode={mode} accentColor={accent} onChange={setMode} />
      </Header>

      {/* Contenedor principal */}
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 flex-1">
        {/* Cabecera Hero con métricas globales */}
        <HeroSection
          completedCount={globalStats.done}
          totalCount={globalStats.total}
          totalRegions={ALL_REGIONS.length}
          accentColor={accent}
        />

        {/* Barra de navegación de reinos (Atlas de Teyvat) */}
        <RegionNav
          regions={ALL_REGIONS}
          activeId={activeId}
          scope={scope}
          theme={resolved}
          completedByRegion={completedByRegion}
          accents={accents}
          onSelect={handleRegionChange}
        />

        {/* Dossier de la nación activa (oculto en modo búsqueda global para enfocar resultados) */}
        {scope === 'region' && (
          <RegionShowcase
            region={region}
            accent={accent}
            zoneAccent={zoneAccent}
            completedCount={regionDone}
            onResetRegion={handleResetRegion}
          />
        )}

        {/* Consola única de búsqueda (región o global), estado y sub-zonas */}
        <FilterBar
          search={search}
          zone={zone}
          zones={region.zones}
          regionName={region.name}
          scope={scope}
          color={accent}
          zoneAccent={zoneAccent}
          visible={visibleQuests.length}
          total={statusFiltered.length}
          onSearch={handleSearchChange}
          onZone={handleZoneChange}
          onScopeChange={handleScopeChange}
          onReset={handleResetAll}
          statusFilter={statusFilter}
          onStatusFilter={handleStatusChange}
        />

        {/* Catálogo de tarjetas de misión */}
        {statusFiltered.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {visibleQuests.map((q) => {
                const cardColor = accents[q.regionId] ?? accent;
                return (
                  <QuestCard
                    key={q.id}
                    quest={q}
                    color={cardColor}
                    completed={isCompleted(q.id)}
                    regionLabel={scope === 'all' ? q.regionName : undefined}
                    onToggle={toggle}
                    onOpen={handleOpenQuest}
                  />
                );
              })}
            </div>

            {/* Expansión incremental accesible de misiones */}
            {hasMore && (
              <div className="mt-12 flex justify-center pb-6">
                <button
                  type="button"
                  onClick={loadMore}
                  aria-label={`Cargar más misiones (${remainingCount} restantes)`}
                  className="min-h-[48px] px-8 py-3.5 rounded-2xl font-bold text-sm
                             bg-surface-raised/95 md:bg-surface-raised/90 md:backdrop-blur-md border border-border-subtle
                             text-fg hover:border-current transition-all duration-300 shadow-md
                             hover:shadow-xl flex items-center justify-center gap-2.5 cursor-pointer
                             hover:-translate-y-0.5 active:scale-95"
                  style={{
                    borderColor: accent + '60',
                    boxShadow: `0 8px 24px -6px ${accent}25`,
                  }}
                >
                  <span>Cargar más misiones ({remainingCount} restantes)</span>
                  <ChevronDown size={16} aria-hidden="true" />
                </button>
              </div>
            )}
          </>
        ) : (
          /* Estado vacío accesible */
          <div
            role="status"
            className="text-center py-24 px-6 rounded-3xl border border-border-subtle bg-surface-raised/90 md:bg-surface-raised/60 md:backdrop-blur-md max-w-lg mx-auto"
          >
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-surface-sunken flex items-center justify-center border border-border-subtle text-fg-subtle">
              <SearchX size={28} aria-hidden="true" />
            </div>
            <h3 className="font-display font-bold text-xl text-fg mb-2">
              Sin misiones encontradas
            </h3>
            <p className="text-fg-subtle text-sm leading-relaxed mb-6">
              {scope === 'all' ? (
                <>No hay coincidencias en ninguna de las 6 regiones para los filtros actuales.</>
              ) : (
                <>
                  No hay coincidencias para los filtros o el término de búsqueda actual en{' '}
                  <strong className="text-fg">{region.name}</strong>.
                </>
              )}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handleResetAll}
                className="min-h-[42px] px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider border cursor-pointer transition-all duration-200"
                style={{
                  backgroundColor: accent + '1f',
                  borderColor: accent + '60',
                  color: accent,
                }}
              >
                Restablecer filtros
              </button>
              {scope === 'region' && search.trim() !== '' && (
                <button
                  type="button"
                  onClick={() => handleScopeChange('all')}
                  className="min-h-[42px] px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider border border-border-subtle bg-surface-sunken text-fg hover:bg-surface cursor-pointer transition-all duration-200"
                >
                  Buscar en las 6 regiones
                </button>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Pie de página con controles discretos de Exportar / Importar JSON */}
      <Footer
        backupSlot={
          <ProgressBackupControls
            completedIds={completedIdList}
            validQuestIds={VALID_QUEST_IDS}
            accentColor={accent}
            onImport={replaceAll}
          />
        }
      />

      {/* Aviso temporal con opción de deshacer al reiniciar una región */}
      {undoState && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-40 sm:max-w-md
                     rounded-2xl border border-border-subtle bg-surface-raised/95 shadow-2xl px-4 py-3
                     flex items-center justify-between gap-3"
          style={{ borderColor: accent + '60' }}
        >
          <span className="text-xs sm:text-sm font-medium text-fg">
            Progreso de <strong>{undoState.regionName}</strong> reiniciado ({undoState.ids.length}).
          </span>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => {
                restoreIds(undoState.ids);
                setUndoState(null);
              }}
              className="min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border transition-colors"
              style={{
                backgroundColor: accent + '20',
                borderColor: accent + '70',
                color: accent,
              }}
            >
              <Undo2 size={13} aria-hidden="true" />
              Deshacer
            </button>
            <button
              type="button"
              onClick={() => setUndoState(null)}
              aria-label="Cerrar aviso"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-fg-subtle hover:text-fg hover:bg-surface-sunken cursor-pointer"
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Códice / Modal de misión interactivo accesible */}
      <QuestModal
        quest={selectedQuest}
        color={modalAccent}
        regionName={modalRegionName}
        completed={selectedQuest ? isCompleted(selectedQuest.id) : false}
        onToggle={toggle}
        onClose={handleCloseModal}
      />
    </div>
  );
}
