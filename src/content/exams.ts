import { useEffect, useState } from 'react';
import type { ExamProblem } from './practice-types';

/**
 * Bộ nạp kho đề: `src/content/exams/<id>.json` (tên file = id), nạp lười theo
 * bài (mỗi tệp một chunk riêng), có cache theo id.
 */
const examModules = import.meta.glob<ExamProblem>('./exams/*.json', {
  import: 'default',
});
const examCache = new Map<string, Promise<ExamProblem | null>>();

const pathOf = (id: string): string => `./exams/${id}.json`;

/** Id các bài có trong kho, xếp theo bảng chữ cái (không cần nạp). */
export function listExamIds(): string[] {
  return Object.keys(examModules)
    .map((p) => p.replace(/^\.\/exams\//, '').replace(/\.json$/, ''))
    .sort();
}

/** Kho có bài với id này hay không. */
export function hasExam(id: string): boolean {
  return pathOf(id) in examModules;
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v);

/** Kiểm dạng tối thiểu để trang không vỡ; kiểm đầy đủ do script nội dung lo. */
function asExam(doc: unknown): ExamProblem | null {
  if (!isObj(doc) || typeof doc.id !== 'string' || typeof doc.title !== 'string')
    return null;
  if (!Array.isArray(doc.subtasks) || !isObj(doc.contest) || !isObj(doc.source))
    return null;
  return doc as unknown as ExamProblem;
}

/** Nạp một bài; `null` khi không có hoặc sai dạng. */
export function loadExam(id: string): Promise<ExamProblem | null> {
  let p = examCache.get(id);
  if (!p) {
    const loader = examModules[pathOf(id)];
    // Lỗi mạng khi nạp chunk: bỏ cache để lần sau thử lại.
    p = loader
      ? loader().then(asExam, () => {
          examCache.delete(id);
          return null;
        })
      : Promise.resolve(null);
    examCache.set(id, p);
  }
  return p;
}

/** Bài thi theo id: `undefined` khi đang nạp, `null` khi không có. */
export function useExam(id: string): ExamProblem | null | undefined {
  const [state, setState] = useState<{
    key: string;
    exam: ExamProblem | null;
  } | null>(null);
  useEffect(() => {
    if (!hasExam(id)) return;
    let alive = true;
    void loadExam(id).then((exam) => {
      if (alive) setState({ key: id, exam });
    });
    return () => {
      alive = false;
    };
  }, [id]);
  if (!hasExam(id)) return null;
  return state?.key === id ? state.exam : undefined;
}
