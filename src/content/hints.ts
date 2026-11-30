import { useEffect, useState } from 'react';
import type { HintsFile, ProblemHints } from './practice-types';

/**
 * Bộ nạp gợi ý nhiều tầng: `src/content/<chuyên đề>/hints.json`, nạp lười
 * theo chuyên đề (mỗi tệp một chunk riêng), có cache theo chuyên đề.
 */
const hintModules = import.meta.glob<HintsFile>('./*/hints.json', {
  import: 'default',
});
const hintCache = new Map<string, Promise<ReadonlyMap<string, ProblemHints>>>();

/** Map rỗng dùng chung cho chuyên đề chưa có gợi ý (giữ tham chiếu ổn định). */
const EMPTY: ReadonlyMap<string, ProblemHints> = new Map();

const isObj = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * Lập chỉ mục gợi ý theo id bài. Bỏ qua mục sai dạng; bài trùng thì giữ mục
 * đầu (script kiểm đã báo lỗi trùng).
 */
export function indexHints(doc: unknown): ReadonlyMap<string, ProblemHints> {
  const list = isObj(doc) && Array.isArray(doc.hints) ? doc.hints : [];
  const map = new Map<string, ProblemHints>();
  for (const h of list as unknown[]) {
    if (!isObj(h) || typeof h.problem !== 'string' || !Array.isArray(h.tiers))
      continue;
    if (!map.has(h.problem)) map.set(h.problem, h as unknown as ProblemHints);
  }
  return map.size ? map : EMPTY;
}

/** Chuyên đề có tệp gợi ý hay không (không cần nạp). */
export function hasHintsFile(subjectId: string): boolean {
  return `./${subjectId}/hints.json` in hintModules;
}

/** Gợi ý của một chuyên đề theo id bài; Map rỗng nếu thiếu tệp. */
export function loadHints(
  subjectId: string,
): Promise<ReadonlyMap<string, ProblemHints>> {
  let p = hintCache.get(subjectId);
  if (!p) {
    const loader = hintModules[`./${subjectId}/hints.json`];
    // Thiếu tệp hoặc nạp lỗi: coi như không có gợi ý; lỗi mạng thì cho thử lại.
    p = loader
      ? loader().then(indexHints, () => {
          hintCache.delete(subjectId);
          return EMPTY;
        })
      : Promise.resolve(EMPTY);
    hintCache.set(subjectId, p);
  }
  return p;
}

/**
 * Gợi ý của chuyên đề: `undefined` khi đang nạp, Map (có thể rỗng) khi xong.
 * Dùng chung cache với `loadHints`, gọi ở nhiều nơi không nạp lại.
 */
export function useProblemHints(
  subjectId: string,
): ReadonlyMap<string, ProblemHints> | undefined {
  const [state, setState] = useState<{
    key: string;
    hints: ReadonlyMap<string, ProblemHints>;
  } | null>(null);
  useEffect(() => {
    if (!hasHintsFile(subjectId)) return;
    let alive = true;
    void loadHints(subjectId).then((hints) => {
      if (alive) setState({ key: subjectId, hints });
    });
    return () => {
      alive = false;
    };
  }, [subjectId]);
  if (!hasHintsFile(subjectId)) return EMPTY;
  return state?.key === subjectId ? state.hints : undefined;
}
