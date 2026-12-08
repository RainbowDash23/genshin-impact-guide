import { describe, it, expect } from 'vitest';
import { ALL_REGIONS } from './index';
import { hasQuestPrerequisites } from '../../lib/quest';

describe('Quest catalog integrity (src/data/regions/*.ts)', () => {
  it('contains all 6 regions and exactly 84 unique quest IDs in range 101–612', () => {
    expect(ALL_REGIONS).toHaveLength(6);

    const allQuests = ALL_REGIONS.flatMap((r) => r.quests);
    expect(allQuests).toHaveLength(84);

    const ids = allQuests.map((q) => q.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(84);

    expect(Math.min(...ids)).toBe(101);
    expect(Math.max(...ids)).toBe(612);
  });

  it('ensures every quest has non-empty fields and a zone declared in its region', () => {
    for (const region of ALL_REGIONS) {
      expect(region.zones.length).toBeGreaterThan(0);

      for (const zone of region.zones) {
        expect(zone.trim().length).toBeGreaterThan(0);
      }

      for (const quest of region.quests) {
        expect(quest.name.trim().length).toBeGreaterThan(0);
        expect(quest.zone.trim().length).toBeGreaterThan(0);
        expect(quest.location.trim().length).toBeGreaterThan(0);
        expect(quest.details.trim().length).toBeGreaterThan(0);
        expect(
          region.zones,
          `Quest ${quest.id} (${quest.name}) zone "${quest.zone}" missing from ${region.id}.zones`,
        ).toContain(quest.zone);
      }
    }
  });

  it('uses unified Spanish sub-zone names without legacy English zone names', () => {
    const legacyEnglishZones = [
      'Wuwang Hill',
      'Tianqiu Valley',
      'Opera Epiclese',
      'Salacia Plain',
      'Beryl Region',
      'Children of Echoes',
      'Scions of the Canopy',
      'Collective of Plenty',
      'Nightsoul Basin',
      'Abyss of Shrinking Flame',
    ];

    const allZones = ALL_REGIONS.flatMap((r) => r.zones);
    for (const englishZone of legacyEnglishZones) {
      expect(allZones).not.toContain(englishZone);
    }

    // Verifica que la misión 103 quedó corregida en Guarida de Stormterror
    const mondstadt = ALL_REGIONS.find((r) => r.id === 'mondstadt');
    const quest103 = mondstadt?.quests.find((q) => q.id === 103);
    expect(quest103?.zone).toBe('Guarida de Stormterror');
  });

  it('accurately detects prerequisites without false positives on "Ninguno.*" variants', () => {
    expect(hasQuestPrerequisites({ requirements: 'Ninguno.' })).toBe(false);
    expect(hasQuestPrerequisites({ requirements: 'Ninguno. Exploración.' })).toBe(false);
    expect(hasQuestPrerequisites({ requirements: 'Ninguno. Solo exploración.' })).toBe(false);
    expect(hasQuestPrerequisites({ requirements: 'Ninguno. Alta dificultad.' })).toBe(false);
    expect(hasQuestPrerequisites({ requirements: '   ' })).toBe(false);
    expect(hasQuestPrerequisites({ requirements: 'Completar Capítulo I: Acto I.' })).toBe(true);
    expect(hasQuestPrerequisites({ requirements: 'Nivel de Aventurero 20+.' })).toBe(true);

    // El metadato explícito tiene prioridad
    expect(
      hasQuestPrerequisites({ requirements: 'Ninguno.', hasPrerequisites: true }),
    ).toBe(true);
    expect(
      hasQuestPrerequisites({ requirements: 'Nivel 30+.', hasPrerequisites: false }),
    ).toBe(false);

    // Verifica las misiones reales del catálogo con "Ninguno"
    const allQuests = ALL_REGIONS.flatMap((r) => r.quests);
    const noneQuests = allQuests.filter((q) => /^ningun/i.test(q.requirements.trim()));
    expect(noneQuests.length).toBeGreaterThan(0);
    for (const q of noneQuests) {
      expect(hasQuestPrerequisites(q), `Quest ${q.id} should not have prerequisites`).toBe(false);
    }
  });
});
