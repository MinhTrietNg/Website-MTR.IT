import { useCallback, useSyncExternalStore } from 'react';
import { getTopicMeta } from '@/content';

/** Tiến độ học lưu trong localStorage, đồng bộ giữa component và giữa tab. */

const PREFIX = 'mtr.progress.';
const LAST_KEY = 'mtr.last';
const EMPTY: Set<string> = new Set<string>();

const cache = new Map<string, Set<string>>();
const listeners = new Set<() => void>();

function keyOf(subjectId: string): string {
  return PREFIX + subjectId;
}

function readStorage(subjectId: string): Set<string> {
  try {
    const raw = window.localStorage.getItem(keyOf(subjectId));
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((x): x is string => typeof x === 'string'));
  } catch {
    return new Set();
  }
}

function writeStorage(subjectId: string, done: Set<string>): void {
  try {
    window.localStorage.setItem(keyOf(subjectId), JSON.stringify([...done]));
  } catch {
    // Chế độ riêng tư hoặc hết dung lượng: vẫn giữ trạng thái trong bộ nhớ.
  }
}

function getDone(subjectId: string): Set<string> {
  let set = cache.get(subjectId);
  if (!set) {
    set = readStorage(subjectId);
    cache.set(subjectId, set);
  }
  return set;
}

let version = 0;

function emit(): void {
  version += 1;
  listeners.forEach((l) => l());
}

function onStorage(e: StorageEvent): void {
  if (e.key === null) {
    cache.clear();
    lastCache = undefined;
    emit();
  } else if (e.key === LAST_KEY) {
    lastCache = undefined;
    emit();
  } else if (e.key.startsWith(PREFIX)) {
    cache.delete(e.key.slice(PREFIX.length));
    emit();
  }
}

function subscribe(listener: () => void): () => void {
  if (listeners.size === 0) window.addEventListener('storage', onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener('storage', onStorage);
  };
}

/** Đặt trạng thái đã học của một chủ đề. */
export function setTopicDone(
  subjectId: string,
  topicId: string,
  value: boolean,
): void {
  const next = new Set(getDone(subjectId));
  if (value) next.add(topicId);
  else next.delete(topicId);
  cache.set(subjectId, next);
  writeStorage(subjectId, next);
  emit();
}

export interface Progress {
  done: Set<string>;
  toggle: (topicId: string) => void;
  isDone: (topicId: string) => boolean;
}

/** Tiến độ của một chuyên đề; mọi component dùng chung một nguồn dữ liệu. */
export function useProgress(subjectId: string): Progress {
  const done = useSyncExternalStore<Set<string>>(
    subscribe,
    () => (subjectId ? getDone(subjectId) : EMPTY),
    () => EMPTY,
  );
  const toggle = useCallback(
    (topicId: string) => {
      if (!subjectId) return;
      setTopicDone(subjectId, topicId, !getDone(subjectId).has(topicId));
    },
    [subjectId],
  );
  const isDone = useCallback((topicId: string) => done.has(topicId), [done]);
  return { done, toggle, isDone };
}

/**
 * Tiến độ của mọi chuyên đề cùng lúc (trang chủ, menu).
 * Trả về hàm đọc tập đã học; component vẽ lại khi bất kỳ tiến độ nào đổi.
 */
export function useAllProgress(): (subjectId: string) => Set<string> {
  const v = useSyncExternalStore(
    subscribe,
    () => version,
    () => 0,
  );
  // `v` làm khoá để hàm đổi danh tính khi dữ liệu đổi.
  return useCallback((subjectId: string) => (v >= 0 ? getDone(subjectId) : EMPTY), [v]);
}

/* ---------- Chủ đề học gần nhất ---------- */

export interface LastVisit {
  subjectId: string;
  topicId: string;
  tab?: string;
}

let lastCache: LastVisit | null | undefined;

function readLast(): LastVisit | null {
  if (lastCache !== undefined) return lastCache;
  let value: LastVisit | null = null;
  try {
    const raw = window.localStorage.getItem(LAST_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === 'object') {
      const o = parsed as Record<string, unknown>;
      if (typeof o.subjectId === 'string' && typeof o.topicId === 'string') {
        value = {
          subjectId: o.subjectId,
          topicId: o.topicId,
          tab: typeof o.tab === 'string' ? o.tab : undefined,
        };
      }
    }
  } catch {
    value = null;
  }
  // Chủ đề đã bị đổi tên hoặc xoá: coi như chưa học.
  if (value && !getTopicMeta(value.subjectId, value.topicId)) value = null;
  lastCache = value;
  return value;
}

/** Ghi lại chủ đề (và tab) đang học để nút "Học tiếp" mở đúng chỗ. */
export function recordVisit(subjectId: string, topicId: string, tab?: string): void {
  const prev = readLast();
  if (prev && prev.subjectId === subjectId && prev.topicId === topicId && prev.tab === tab) {
    return;
  }
  const next: LastVisit = { subjectId, topicId, tab };
  lastCache = next;
  try {
    window.localStorage.setItem(LAST_KEY, JSON.stringify(next));
  } catch {
    // Bỏ qua: chỉ mất tính năng "Học tiếp".
  }
  emit();
}

export function lastVisitHref(v: LastVisit): string {
  const base = `/hoc/${v.subjectId}/${v.topicId}`;
  return v.tab ? `${base}?tab=${encodeURIComponent(v.tab)}` : base;
}

/** Chủ đề học gần nhất còn tồn tại, hoặc null. */
export function useLastVisited(): LastVisit | null {
  return useSyncExternalStore(subscribe, readLast, () => null);
}
