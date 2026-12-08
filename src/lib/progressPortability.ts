// ─────────────────────────────────────────────────────────────
//  lib/progressPortability.ts
//  Exportación e importación validada del progreso en JSON.
// ─────────────────────────────────────────────────────────────
import { sanitizeQuestIds } from './progressStorage';

export const MAX_IMPORT_BYTES = 100 * 1024;
export const MAX_IMPORT_ITEMS = 5000;

export interface ProgressBackupPayload {
  version: 1;
  app: 'genshin-quest-guide';
  exportedAt: string;
  completedIds: number[];
}

export type ImportProgressResult =
  | { ok: true; ids: number[]; ignoredCount: number }
  | { ok: false; error: string };

export function createProgressBackup(ids: Iterable<number>): ProgressBackupPayload {
  const clean = sanitizeQuestIds([...ids]).sort((a, b) => a - b);
  return {
    version: 1,
    app: 'genshin-quest-guide',
    exportedAt: new Date().toISOString(),
    completedIds: clean,
  };
}

export function serializeProgressBackup(ids: Iterable<number>): string {
  return JSON.stringify(createProgressBackup(ids), null, 2);
}

/**
 * Valida un JSON importado. Acepta el formato estructurado
 * `{ completedIds: number[] }` o un array plano `[101, 102]`.
 * Filtra los IDs contra el catálogo válido para evitar datos corruptos.
 */
export function parseProgressBackup(
  rawJson: string,
  validQuestIds: ReadonlySet<number>,
): ImportProgressResult {
  if (typeof rawJson !== 'string' || rawJson.trim().length === 0) {
    return {
      ok: false,
      error: 'El archivo está vacío.',
    };
  }

  if (rawJson.length > MAX_IMPORT_BYTES) {
    return {
      ok: false,
      error: 'El archivo excede el tamaño máximo permitido (100 KB).',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      ok: false,
      error: 'El archivo no contiene un JSON válido.',
    };
  }

  let candidateArray: unknown;
  if (Array.isArray(parsed)) {
    candidateArray = parsed;
  } else if (
    parsed !== null &&
    typeof parsed === 'object' &&
    Object.prototype.hasOwnProperty.call(parsed, 'completedIds') &&
    Array.isArray((parsed as { completedIds: unknown }).completedIds)
  ) {
    candidateArray = (parsed as { completedIds: unknown[] }).completedIds;
  } else {
    return {
      ok: false,
      error:
        'Formato no reconocido. Se esperaba un respaldo con "completedIds" o una lista de IDs numéricos.',
    };
  }

  const rawItems = candidateArray as unknown[];
  if (rawItems.length > MAX_IMPORT_ITEMS) {
    return {
      ok: false,
      error: 'El archivo contiene demasiados elementos para ser un respaldo válido.',
    };
  }
  const sanitized = sanitizeQuestIds(rawItems);
  const validIds = sanitized.filter((id) => validQuestIds.has(id));
  const ignoredCount = rawItems.length - validIds.length;

  if (rawItems.length > 0 && validIds.length === 0) {
    return {
      ok: false,
      error: 'Ninguno de los IDs del archivo corresponde a misiones válidas del catálogo.',
    };
  }

  return {
    ok: true,
    ids: validIds,
    ignoredCount,
  };
}
