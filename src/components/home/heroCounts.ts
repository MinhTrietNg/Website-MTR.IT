import { getRoadmap } from '@/content';
import { orderedSubjects } from '@/lib/taxonomy';
import { hasVisualization } from '@/visualizer/registry';

/** Số liệu hero trang chủ, đếm thẳng từ nội dung (không viết cứng con số nào). */
export interface HeroCounts {
  /** Id các chuyên đề đang mở, theo thứ tự hiển thị; dùng để nạp số bài tập. */
  ids: string[];
  /** Số chuyên đề đang mở. */
  subjects: number;
  /** Tổng số chủ đề trong lộ trình của các chuyên đề đang mở. */
  topics: number;
  /** Số chủ đề trong số đó có trình mô phỏng. */
  sims: number;
}

/** Đếm chuyên đề đang mở, chủ đề và chủ đề có mô phỏng. */
export function heroCounts(): HeroCounts {
  const open = orderedSubjects().filter((o) => o.open);
  let topics = 0;
  let sims = 0;
  for (const o of open) {
    const list = getRoadmap(o.subject.id).topics;
    topics += list.length;
    sims += list.filter((t) => hasVisualization(t.id)).length;
  }
  return { ids: open.map((o) => o.subject.id), subjects: open.length, topics, sims };
}
