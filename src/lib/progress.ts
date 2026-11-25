import { useCallback, useSyncExternalStore } from 'react';

/** Tiến độ học lưu trong localStorage, đồng bộ giữa component và giữa tab. */

const PREFIX = 'mtr.progress.';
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

function emit(): void {
  listeners.forEach((l) => l());
}

function onStorage(e: StorageEvent): void {
  if (e.key === null) {
    cache.clear();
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
