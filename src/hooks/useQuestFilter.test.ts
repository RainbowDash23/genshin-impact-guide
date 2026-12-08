import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { normalizeSearchText, useQuestFilter, type FilterableQuest } from './useQuestFilter';

const SAMPLE_QUESTS: FilterableQuest[] = [
  {
    id: 101,
    name: 'La lluvia deja espacio al arcoíris',
    zone: 'Ciudad de Mondstadt',
    location: 'Herrería de Wagner',
    requirements: 'Completar Capítulo I: Acto I.',
    details: 'Wagner pide minerales especiales de las minas.',
    regionName: 'Mondstadt',
  },
  {
    id: 501,
    name: 'Misterio en la Opera',
    zone: 'Ópera Epíclesis',
    location: 'Ópera Epíclesis — camerinos',
    requirements: 'Completar Capítulo IV: Acto II.',
    details: 'Un cantante desaparece antes del estreno por un complot Fatui.',
    regionName: 'Fontaine',
  },
  {
    id: 603,
    name: 'La canción del fuego sagrado',
    zone: 'Cuenca del Alma de la Noche',
    location: 'Cuenca del Alma de la Noche',
    requirements: 'Completar el arco del Alma de la Noche.',
    details: 'Purifica los 5 manantiales corruptos con poder Nightsoul.',
    regionName: 'Natlan',
  },
];

describe('useQuestFilter', () => {
  it('normalizes accents, case and whitespace', () => {
    expect(normalizeSearchText('  Ópera Epíclesis  ')).toBe('opera epiclesis');
    expect(normalizeSearchText('Canción Árbol')).toBe('cancion arbol');
  });

  it('matches Spanish queries ignoring diacritics across title, zone, requirements and details', () => {
    const { result } = renderHook(() => useQuestFilter(SAMPLE_QUESTS));

    act(() => result.current.setSearch('  arcoiris  '));
    expect(result.current.filtered.map((q) => q.id)).toEqual([101]);

    act(() => result.current.setSearch('opera epiclesis'));
    expect(result.current.filtered.map((q) => q.id)).toEqual([501]);

    act(() => result.current.setSearch('capitulo iv'));
    expect(result.current.filtered.map((q) => q.id)).toEqual([501]);

    act(() => result.current.setSearch('manantiales'));
    expect(result.current.filtered.map((q) => q.id)).toEqual([603]);
  });

  it('supports multi-region search by regionName and combines with zone filter', () => {
    const { result } = renderHook(() => useQuestFilter(SAMPLE_QUESTS));

    act(() => result.current.setSearch('natlan'));
    expect(result.current.filtered.map((q) => q.id)).toEqual([603]);

    act(() => {
      result.current.setSearch('completar');
      result.current.setZone('Ópera Epíclesis');
    });
    expect(result.current.filtered.map((q) => q.id)).toEqual([501]);
  });

  it('memoizes reset callback stably across rerenders and clears filters', () => {
    const { result, rerender } = renderHook(
      ({ quests }) => useQuestFilter(quests, { initialSearch: 'opera', initialZone: 'Ópera Epíclesis' }),
      { initialProps: { quests: SAMPLE_QUESTS } },
    );

    const firstReset = result.current.reset;
    expect(result.current.filtered).toHaveLength(1);

    rerender({ quests: SAMPLE_QUESTS });
    expect(result.current.reset).toBe(firstReset);

    act(() => result.current.reset());
    expect(result.current.search).toBe('');
    expect(result.current.zone).toBe('all');
    expect(result.current.filtered).toHaveLength(3);
  });
});
