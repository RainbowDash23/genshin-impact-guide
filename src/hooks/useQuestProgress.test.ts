import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useQuestProgress } from './useQuestProgress';
import {
  PROGRESS_STORAGE_KEY,
  type ProgressStorageAdapter,
} from '../lib/progressStorage';
import {
  MAX_IMPORT_BYTES,
  parseProgressBackup,
  serializeProgressBackup,
} from '../lib/progressPortability';

describe('useQuestProgress & progress portability', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads persisted IDs and writes updates to localStorage', () => {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify([101, 204]));

    const { result } = renderHook(() => useQuestProgress());
    expect(result.current.isCompleted(101)).toBe(true);
    expect(result.current.isCompleted(204)).toBe(true);
    expect(result.current.isCompleted(301)).toBe(false);

    act(() => result.current.toggle(301));
    expect(result.current.isCompleted(301)).toBe(true);
    expect(JSON.parse(window.localStorage.getItem(PROGRESS_STORAGE_KEY) ?? '[]')).toEqual(
      expect.arrayContaining([101, 204, 301]),
    );

    act(() => result.current.resetRegion([101, 204]));
    expect(result.current.isCompleted(101)).toBe(false);
    expect(result.current.isCompleted(301)).toBe(true);

    act(() => result.current.restoreIds([101]));
    expect(result.current.isCompleted(101)).toBe(true);
  });

  it('recovers gracefully from corrupted JSON and invalid entries in localStorage', () => {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, '{corrupt json!!!');
    const { result: corrupt } = renderHook(() => useQuestProgress());
    expect(corrupt.current.completed.size).toBe(0);

    window.localStorage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify([101, 'bad', -5, 3.14, null, 101, 202]),
    );
    const { result: mixed } = renderHook(() => useQuestProgress());
    expect([...mixed.current.completed].sort((a, b) => a - b)).toEqual([101, 202]);
  });

  it('keeps working in memory when localStorage throws (private mode / blocked storage)', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });

    const { result } = renderHook(() => useQuestProgress());
    expect(result.current.completed.size).toBe(0);

    act(() => result.current.toggle(105));
    expect(result.current.isCompleted(105)).toBe(true);
  });

  it('synchronizes changes across tabs via storage event without echoing save', () => {
    const saveSpy = vi.fn();
    let listener: ((ids: number[]) => void) | null = null;

    const customAdapter: ProgressStorageAdapter = {
      load: () => [101],
      save: saveSpy,
      subscribe: (cb) => {
        listener = cb;
        return () => {
          listener = null;
        };
      },
    };

    const { result } = renderHook(() => useQuestProgress(customAdapter));
    expect(result.current.isCompleted(101)).toBe(true);
    expect(saveSpy).not.toHaveBeenCalled();

    act(() => {
      listener?.([201, 301]);
    });
    expect(result.current.isCompleted(101)).toBe(false);
    expect(result.current.isCompleted(201)).toBe(true);
    expect(result.current.isCompleted(301)).toBe(true);
    expect(saveSpy).not.toHaveBeenCalled();
  });

  it('exports and validates imported JSON backups safely', () => {
    const validIds = new Set([101, 102, 201, 612]);
    const serialized = serializeProgressBackup([612, 101, 101]);
    const parsed = parseProgressBackup(serialized, validIds);
    expect(parsed).toEqual({ ok: true, ids: [101, 612], ignoredCount: 0 });

    // Acepta también array plano y filtra IDs desconocidos o inválidos
    const mixed = parseProgressBackup(JSON.stringify([101, 9999, '<script>', 201]), validIds);
    expect(mixed).toEqual({ ok: true, ids: [101, 201], ignoredCount: 2 });

    // Rechaza JSON inválido, formato incorrecto, IDs todos inválidos o archivos sobredimensionados
    expect(parseProgressBackup('not-json', validIds).ok).toBe(false);
    expect(parseProgressBackup(JSON.stringify({ foo: 'bar' }), validIds).ok).toBe(false);
    expect(parseProgressBackup(JSON.stringify([9999]), validIds).ok).toBe(false);
    expect(parseProgressBackup(' '.repeat(MAX_IMPORT_BYTES + 10), validIds).ok).toBe(false);
  });
});
