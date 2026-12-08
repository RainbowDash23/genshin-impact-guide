// ─────────────────────────────────────────────────────────────
//  hooks/useProgressivePagination.ts
//  Gestiona la carga progresiva de elementos en lotes para
//  reducir la densidad inicial de nodos en el DOM.
//  Ajusta el tamaño de lote según el breakpoint (12 en móvil/tablet,
//  18 en escritorio) y mantiene coherencia al cambiar de viewport.
// ─────────────────────────────────────────────────────────────
import { useState, useEffect, useCallback, useRef } from 'react';

export interface UseProgressivePaginationOptions {
  totalItems: number;
  resetDependencies?: readonly unknown[];
}

export interface UseProgressivePaginationReturn {
  visibleCount: number;
  batchSize: number;
  hasMore: boolean;
  remainingCount: number;
  loadMore: () => void;
  resetPagination: () => void;
}

const DESKTOP_QUERY = '(min-width: 1024px)';
export const DESKTOP_BATCH = 18;
export const MOBILE_BATCH = 12;

function getBatchSize(): number {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return MOBILE_BATCH;
  }
  return window.matchMedia(DESKTOP_QUERY).matches ? DESKTOP_BATCH : MOBILE_BATCH;
}

export function useProgressivePagination({
  totalItems,
  resetDependencies,
}: UseProgressivePaginationOptions): UseProgressivePaginationReturn {
  const [batchSize, setBatchSize] = useState<number>(getBatchSize);
  const [visibleCount, setVisibleCount] = useState<number>(getBatchSize);

  // Sincroniza el tamaño de lote al cruzar el breakpoint desktop/móvil:
  // si crece a desktop amplía al menos hasta el lote inicial de escritorio
  // sin contraer elementos que el usuario ya desplegó.
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const mql = window.matchMedia(DESKTOP_QUERY);
    const handleChange = (e: MediaQueryListEvent) => {
      const nextBatch = e.matches ? DESKTOP_BATCH : MOBILE_BATCH;
      setBatchSize(nextBatch);
      setVisibleCount((prev) => Math.max(prev, nextBatch));
    };

    mql.addEventListener('change', handleChange);
    return () => {
      mql.removeEventListener('change', handleChange);
    };
  }, []);

  const resetPagination = useCallback(() => {
    setVisibleCount(batchSize);
  }, [batchSize]);

  const prevDepsRef = useRef<readonly unknown[] | undefined>(resetDependencies);

  useEffect(() => {
    if (!resetDependencies) return;

    const prevDeps = prevDepsRef.current;
    const hasChanged =
      !prevDeps ||
      prevDeps.length !== resetDependencies.length ||
      resetDependencies.some((dep, i) => !Object.is(dep, prevDeps[i]));

    if (hasChanged) {
      setVisibleCount(batchSize);
    }
    prevDepsRef.current = resetDependencies;
  }, [resetDependencies, batchSize]);

  const loadMore = useCallback(() => {
    setVisibleCount((prev) => Math.min(totalItems, prev + batchSize));
  }, [batchSize, totalItems]);

  const effectiveVisible = Math.min(visibleCount, totalItems);
  const hasMore = effectiveVisible < totalItems;
  const remainingCount = Math.max(0, totalItems - effectiveVisible);

  return {
    visibleCount: effectiveVisible,
    batchSize,
    hasMore,
    remainingCount,
    loadMore,
    resetPagination,
  };
}
