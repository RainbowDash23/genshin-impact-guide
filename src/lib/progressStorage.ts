// ─────────────────────────────────────────────────────────────
//  lib/progressStorage.ts
//  Abstracción de persistencia para el progreso de misiones.
//  Desacopla la UI de localStorage para poder conectar una API /
//  Postgres (p. ej. Neon) en el futuro sin reescribir componentes.
// ─────────────────────────────────────────────────────────────

export const PROGRESS_STORAGE_KEY = 'genshin-quest-progress';

export interface ProgressStorageAdapter {
  load(): number[];
  save(ids: number[]): void;
  subscribe?(listener: (ids: number[]) => void): () => void;
}

/** Valida y depura una entrada arbitraria a un array deduplicado de IDs numéricos positivos. */
export function sanitizeQuestIds(input: unknown): number[] {
  if (!Array.isArray(input)) return [];
  const valid = new Set<number>();
  for (const item of input) {
    if (typeof item === 'number' && Number.isInteger(item) && item > 0) {
      valid.add(item);
    }
  }
  return [...valid];
}

function parseRawIds(raw: string | null): number[] {
  if (!raw) return [];
  try {
    return sanitizeQuestIds(JSON.parse(raw));
  } catch {
    return [];
  }
}

export const localStorageProgressAdapter: ProgressStorageAdapter = {
  load(): number[] {
    if (typeof window === 'undefined') return [];
    try {
      return parseRawIds(window.localStorage.getItem(PROGRESS_STORAGE_KEY));
    } catch {
      return [];
    }
  },

  save(ids: number[]): void {
    if (typeof window === 'undefined') return;
    try {
      const clean = sanitizeQuestIds(ids);
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // Modo privado, cuota excedida o storage bloqueado:
      // el progreso sigue funcionando en memoria sin romper la app.
    }
  },

  subscribe(listener: (ids: number[]) => void): () => void {
    if (typeof window === 'undefined') return () => {};
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== PROGRESS_STORAGE_KEY) return;
      listener(parseRawIds(event.newValue));
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  },
};
