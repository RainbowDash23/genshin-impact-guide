// ─────────────────────────────────────────────────────────────
//  hooks/useQuestProgress.ts
//  Maneja el estado de misiones completadas desacoplado detrás
//  de ProgressStorageAdapter (por defecto localStorage).
//  - Sin efectos secundarios dentro de updaters de setState.
//  - Lectura/escritura blindada con validación de IDs.
//  - Sincronización automática entre pestañas vía evento storage.
// ─────────────────────────────────────────────────────────────
import { useState, useCallback, useEffect, useRef } from 'react';
import {
  localStorageProgressAdapter,
  sanitizeQuestIds,
  type ProgressStorageAdapter,
} from '../lib/progressStorage';

export function useQuestProgress(
  adapter: ProgressStorageAdapter = localStorageProgressAdapter,
) {
  const [completed, setCompleted] = useState<Set<number>>(
    () => new Set(adapter.load()),
  );

  // Evita escribir en el montaje inicial o re-escribir un cambio recién llegado de otra pestaña
  const skipNextSaveRef = useRef(true);

  useEffect(() => {
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }
    adapter.save([...completed]);
  }, [completed, adapter]);

  useEffect(() => {
    if (!adapter.subscribe) return;
    return adapter.subscribe((incomingIds) => {
      skipNextSaveRef.current = true;
      setCompleted(new Set(sanitizeQuestIds(incomingIds)));
    });
  }, [adapter]);

  const toggle = useCallback((id: number) => {
    setCompleted((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const isCompleted = useCallback(
    (id: number) => completed.has(id),
    [completed],
  );

  const resetRegion = useCallback((questIds: number[]) => {
    setCompleted((prev) => {
      const next = new Set(prev);
      questIds.forEach((id) => next.delete(id));
      return next;
    });
  }, []);

  const restoreIds = useCallback((questIds: number[]) => {
    const clean = sanitizeQuestIds(questIds);
    if (clean.length === 0) return;
    setCompleted((prev) => {
      const next = new Set(prev);
      clean.forEach((id) => next.add(id));
      return next;
    });
  }, []);

  const replaceAll = useCallback((questIds: number[]) => {
    setCompleted(new Set(sanitizeQuestIds(questIds)));
  }, []);

  return { completed, toggle, isCompleted, resetRegion, restoreIds, replaceAll };
}
