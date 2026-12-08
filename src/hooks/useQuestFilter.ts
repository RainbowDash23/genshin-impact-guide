// ─────────────────────────────────────────────────────────────
//  hooks/useQuestFilter.ts
//  Lógica de búsqueda en español (normalizada sin diacríticos)
//  y filtrado por sub-zona. Soporta búsqueda por región o global.
// ─────────────────────────────────────────────────────────────
import { useState, useMemo, useCallback } from 'react';
import type { Quest } from '../types/quest';

export interface FilterableQuest extends Quest {
  regionName?: string;
}

/** Normaliza texto eliminando tildes/diacríticos, mayúsculas y espacios sobrantes. */
export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export interface UseQuestFilterOptions {
  initialSearch?: string;
  initialZone?: string;
}

export function useQuestFilter<T extends FilterableQuest>(
  quests: T[],
  options?: UseQuestFilterOptions,
) {
  const [search, setSearch] = useState(options?.initialSearch ?? '');
  const [zone, setZone] = useState(options?.initialZone ?? 'all');

  const filtered = useMemo(() => {
    const query = normalizeSearchText(search);

    return quests.filter((q) => {
      const matchZone = zone === 'all' || q.zone === zone;
      if (!matchZone) return false;
      if (!query) return true;

      const haystack = normalizeSearchText(
        [
          q.name,
          q.zone,
          q.location,
          q.requirements,
          q.details,
          q.chain ?? '',
          q.regionName ?? '',
        ].join(' '),
      );

      return haystack.includes(query);
    });
  }, [quests, search, zone]);

  const reset = useCallback(() => {
    setSearch('');
    setZone('all');
  }, []);

  return { search, zone, filtered, setSearch, setZone, reset };
}
