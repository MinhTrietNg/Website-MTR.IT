import type { TopicMeta } from '@/content/types';
import { RELEVANCE_LABEL } from './model';
import './RelevanceBadge.css';

interface RelevanceBadgeProps {
  value: TopicMeta['hsgRelevance'];
}

/** Nhãn mức liên quan HSG: Cốt lõi / Quan trọng / Nâng cao. */
export default function RelevanceBadge({ value }: RelevanceBadgeProps) {
  const label = RELEVANCE_LABEL[value] ?? value;
  return <span className={`roadmap-badge roadmap-badge--${value}`}>{label}</span>;
}
