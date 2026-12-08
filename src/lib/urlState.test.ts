import { describe, it, expect } from 'vitest';
import { ALL_REGIONS } from '../data/regions/index';
import {
  MAX_SEARCH_QUERY_LENGTH,
  buildUrlSearch,
  parseUrlState,
  sanitizeUrlQuery,
} from './urlState';

describe('urlState deep-linking & input sanitization', () => {
  it('parses valid URL query parameters accurately', () => {
    const parsed = parseUrlState(
      '?region=fontaine&status=completed&zone=%C3%93pera%20Ep%C3%ADclesis&q=cantante&quest=501',
      ALL_REGIONS,
    );

    expect(parsed).toEqual({
      regionId: 'fontaine',
      scope: 'region',
      questId: 501,
      status: 'completed',
      zone: 'Ópera Epíclesis',
      q: 'cantante',
    });
  });

  it('rejects unknown regions, statuses, zones and non-catalog quest IDs via allowlist', () => {
    const parsed = parseUrlState(
      '?region=snezhnaya&scope=invalid&status=hacked&zone=Unknown&quest=99999',
      ALL_REGIONS,
    );

    expect(parsed).toEqual({
      regionId: ALL_REGIONS[0].id,
      scope: 'region',
      questId: null,
      status: 'all',
      zone: 'all',
      q: '',
    });
  });

  it('strips control characters and enforces max query length on ?q=', () => {
    const dirty = `\u0000\u001b${'a'.repeat(MAX_SEARCH_QUERY_LENGTH + 50)}`;
    const clean = sanitizeUrlQuery(dirty);

    expect(clean).toHaveLength(MAX_SEARCH_QUERY_LENGTH);
    expect(clean).toBe('a'.repeat(MAX_SEARCH_QUERY_LENGTH));
  });

  it('serializes minimal clean query strings and omits default values', () => {
    const defaultSearch = buildUrlSearch(
      {
        regionId: ALL_REGIONS[0].id,
        scope: 'region',
        questId: null,
        status: 'all',
        zone: 'all',
        q: '   ',
      },
      ALL_REGIONS[0].id,
    );
    expect(defaultSearch).toBe('');

    const globalSearch = buildUrlSearch(
      {
        regionId: 'natlan',
        scope: 'all',
        questId: 605,
        status: 'pending',
        zone: 'Vástagos del Eco',
        q: 'volcan',
      },
      ALL_REGIONS[0].id,
    );
    expect(globalSearch).toBe('?region=natlan&scope=all&quest=605&status=pending&q=volcan');
  });
});
