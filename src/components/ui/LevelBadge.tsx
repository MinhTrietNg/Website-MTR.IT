import type { TopicMeta } from '@/content/types';
import { inferLevel, LEVEL_LABEL, LEVEL_TITLE } from '@/lib/taxonomy';
import './LevelBadge.css';

/** Nhãn mức THCS / THPT / VOI; thiếu `level` thì suy từ độ khó. */
export default function LevelBadge({ topic }: { topic: TopicMeta }) {
  const level = inferLevel(topic);
  return (
    <abbr className={`level-badge level-badge--${level}`} title={LEVEL_TITLE[level]}>
      {LEVEL_LABEL[level]}
    </abbr>
  );
}
