// ─────────────────────────────────────────────────────────────
//  lib/urlState.ts
//  Sincronización limpia entre la URL y el estado navegable:
//  ?region=...&scope=...&quest=...&status=...&zone=...&q=...
//  - pushState para navegación (región, alcance global, modal).
//  - replaceState para filtros y búsqueda en vivo.
// ─────────────────────────────────────────────────────────────
import type { StatusFilter } from '../components/ui/FilterBar';
import type { Region } from '../types/quest';

export type SearchScope = 'region' | 'all';

export interface UrlAppState {
  regionId: string;
  scope: SearchScope;
  questId: number | null;
  status: StatusFilter;
  zone: string;
  q: string;
}

export const MAX_SEARCH_QUERY_LENGTH = 120;

const VALID_STATUSES: ReadonlySet<StatusFilter> = new Set([
  'all',
  'pending',
  'completed',
]);

/** Limpia caracteres de control y limita longitud para evitar abuso por URL. */
export function sanitizeUrlQuery(raw: string | null): string {
  if (!raw) return '';
  let clean = '';
  for (let i = 0; i < raw.length && clean.length < MAX_SEARCH_QUERY_LENGTH; i++) {
    const code = raw.charCodeAt(i);
    if (code >= 0x20 && code !== 0x7f) {
      clean += raw[i];
    }
  }
  return clean;
}

export function parseUrlState(
  searchString: string,
  regions: Region[],
): UrlAppState {
  const defaultRegion = regions[0];
  const params = new URLSearchParams(searchString);

  const rawRegion = params.get('region');
  const matchedRegion =
    regions.find((r) => r.id === rawRegion) ?? defaultRegion;

  const rawScope = params.get('scope');
  const scope: SearchScope = rawScope === 'all' ? 'all' : 'region';

  const rawStatus = params.get('status') as StatusFilter | null;
  const status: StatusFilter =
    rawStatus && VALID_STATUSES.has(rawStatus) ? rawStatus : 'all';

  const rawZone = params.get('zone');
  const zone =
    scope === 'region' && rawZone && matchedRegion.zones.includes(rawZone)
      ? rawZone
      : 'all';

  const q = sanitizeUrlQuery(params.get('q'));

  const rawQuest = params.get('quest');
  let questId: number | null = null;
  if (rawQuest && /^\d+$/.test(rawQuest)) {
    const parsed = Number(rawQuest);
    const exists = regions.some((r) => r.quests.some((item) => item.id === parsed));
    if (exists) {
      questId = parsed;
    }
  }

  return {
    regionId: matchedRegion.id,
    scope,
    questId,
    status,
    zone,
    q,
  };
}

export function buildUrlSearch(
  state: UrlAppState,
  defaultRegionId: string,
): string {
  const params = new URLSearchParams();

  if (state.regionId && state.regionId !== defaultRegionId) {
    params.set('region', state.regionId);
  }
  if (state.scope === 'all') {
    params.set('scope', 'all');
  }
  if (state.questId !== null) {
    params.set('quest', String(state.questId));
  }
  if (state.status !== 'all') {
    params.set('status', state.status);
  }
  if (state.scope === 'region' && state.zone !== 'all') {
    params.set('zone', state.zone);
  }
  const cleanQ = sanitizeUrlQuery(state.q);
  if (cleanQ.trim() !== '') {
    params.set('q', cleanQ);
  }

  const serialized = params.toString();
  return serialized ? `?${serialized}` : '';
}

export function syncUrlState(
  state: UrlAppState,
  defaultRegionId: string,
  mode: 'push' | 'replace',
): void {
  if (typeof window === 'undefined') return;
  const nextSearch = buildUrlSearch(state, defaultRegionId);
  const currentSearch = window.location.search;
  if (nextSearch === currentSearch) return;

  const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
  try {
    if (mode === 'push') {
      window.history.pushState(null, '', nextUrl);
    } else {
      window.history.replaceState(null, '', nextUrl);
    }
  } catch {
    // Entornos restringidos (p. ej. file:// o sandbox): ignorar sin romper la app.
  }
}
