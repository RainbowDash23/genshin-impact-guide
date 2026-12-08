import { describe, it, expect, vi, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import {
  DESKTOP_BATCH,
  MOBILE_BATCH,
  useProgressivePagination,
} from './useProgressivePagination';

function mockDesktopMedia(initialDesktop: boolean) {
  let matches = initialDesktop;
  const listeners = new Set<(e: MediaQueryListEvent) => void>();

  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      get matches() {
        return matches;
      },
      media: '(min-width: 1024px)',
      addEventListener: (_: string, cb: (e: MediaQueryListEvent) => void) => listeners.add(cb),
      removeEventListener: (_: string, cb: (e: MediaQueryListEvent) => void) =>
        listeners.delete(cb),
    })),
  );

  return {
    setDesktop(next: boolean) {
      matches = next;
      listeners.forEach((cb) => cb({ matches } as MediaQueryListEvent));
    },
  };
}

describe('useProgressivePagination', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('uses mobile batch (12) on small viewports and loads more incrementally', () => {
    mockDesktopMedia(false);

    const { result } = renderHook(() =>
      useProgressivePagination({ totalItems: 30, resetDependencies: ['mondstadt'] }),
    );

    expect(result.current.batchSize).toBe(MOBILE_BATCH);
    expect(result.current.visibleCount).toBe(12);
    expect(result.current.remainingCount).toBe(18);
    expect(result.current.hasMore).toBe(true);

    act(() => result.current.loadMore());
    expect(result.current.visibleCount).toBe(24);
    expect(result.current.remainingCount).toBe(6);

    act(() => result.current.loadMore());
    expect(result.current.visibleCount).toBe(30);
    expect(result.current.hasMore).toBe(false);
  });

  it('uses desktop batch (18) and resets when resetDependencies change', () => {
    mockDesktopMedia(true);

    const { result, rerender } = renderHook(
      ({ region }) =>
        useProgressivePagination({ totalItems: 40, resetDependencies: [region] }),
      { initialProps: { region: 'mondstadt' } },
    );

    expect(result.current.batchSize).toBe(DESKTOP_BATCH);
    expect(result.current.visibleCount).toBe(18);

    act(() => result.current.loadMore());
    expect(result.current.visibleCount).toBe(36);

    rerender({ region: 'liyue' });
    expect(result.current.visibleCount).toBe(18);
  });

  it('expands visible count when resizing from mobile to desktop without shrinking expanded lists', () => {
    const controller = mockDesktopMedia(false);

    const { result } = renderHook(() =>
      useProgressivePagination({ totalItems: 40 }),
    );

    expect(result.current.visibleCount).toBe(12);

    act(() => controller.setDesktop(true));
    expect(result.current.batchSize).toBe(18);
    expect(result.current.visibleCount).toBe(18);

    act(() => result.current.loadMore());
    expect(result.current.visibleCount).toBe(36);

    act(() => controller.setDesktop(false));
    expect(result.current.batchSize).toBe(12);
    expect(result.current.visibleCount).toBe(36);
  });
});
