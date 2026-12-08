// ─────────────────────────────────────────────────────────────
//  lib/quest.ts
//  Utilidades puras sobre misiones de mundo.
// ─────────────────────────────────────────────────────────────
import type { Quest } from '../types/quest';

const NO_PREREQUISITE_PATTERN = /^(ningun[oa]?|sin requisitos?)\b/i;

/**
 * Determina si una misión posee prerrequisitos reales.
 * Prioriza el metadato explícito `hasPrerequisites` si existe;
 * en caso contrario analiza `requirements` evitando falsos positivos
 * como "Ninguno.", "Ninguno. Exploración." o "Ninguno. Alta dificultad.".
 */
export function hasQuestPrerequisites(
  quest: Pick<Quest, 'requirements'> & { hasPrerequisites?: boolean },
): boolean {
  if (typeof quest.hasPrerequisites === 'boolean') {
    return quest.hasPrerequisites;
  }
  const normalized = quest.requirements.trim();
  if (!normalized) return false;
  return !NO_PREREQUISITE_PATTERN.test(normalized);
}
