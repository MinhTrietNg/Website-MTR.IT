import { getOrderedTopics, getRoadmap } from '@/content';
import { subjects } from '@/content/subjects';
import type { Subject, TopicMeta } from '@/content/types';

/** Thuật ngữ dùng chung: track của chuyên đề, mức của chủ đề, nhãn HSG. */

export type TrackId = NonNullable<Subject['track']>;
export type LevelId = NonNullable<TopicMeta['level']>;

export interface TrackInfo {
  id: TrackId;
  label: string;
  desc: string;
}

export const TRACKS: TrackInfo[] = [
  { id: 'foundation', label: 'Nền tảng', desc: 'Làm quen C++ và tư duy thuật toán' },
  { id: 'core', label: 'Cốt lõi', desc: 'Kiến thức trọng tâm của kỳ thi HSG' },
  { id: 'advanced', label: 'Nâng cao', desc: 'Chủ đề khó cho vòng Quốc gia' },
];

const TRACK_RANK: Record<TrackId, number> = { foundation: 0, core: 1, advanced: 2 };

export const LEVEL_LABEL: Record<LevelId, string> = {
  thcs: 'THCS',
  thpt: 'THPT',
  voi: 'VOI',
};

export const LEVEL_TITLE: Record<LevelId, string> = {
  thcs: 'Mức thi HSG cấp THCS',
  thpt: 'Mức thi HSG cấp THPT',
  voi: 'Kỳ thi chọn học sinh giỏi Quốc gia môn Tin học',
};

export const RELEVANCE_LABEL: Record<TopicMeta['hsgRelevance'], string> = {
  core: 'Trọng tâm',
  important: 'Quan trọng',
  advanced: 'Mở rộng',
};

/** Thiếu `track` thì coi là cốt lõi. */
export function trackOf(subject: Subject): TrackId {
  return subject.track ?? 'core';
}

/** Mức của chủ đề; thiếu `level` thì suy từ độ khó. */
export function inferLevel(topic: TopicMeta): LevelId {
  if (topic.level) return topic.level;
  if (topic.difficulty <= 2) return 'thcs';
  if (topic.difficulty <= 4) return 'thpt';
  return 'voi';
}

export interface OrderedSubject {
  subject: Subject;
  /** Số thứ tự toàn cục, bắt đầu từ 1 (hiển thị 01, 02, ...). */
  no: number;
  track: TrackId;
  topicCount: number;
  /** Có thể vào học: đang mở và đã có ít nhất một chủ đề. */
  open: boolean;
}

/** Chuyên đề theo đường học: track, rồi `order` (thiếu xếp cuối), rồi thứ tự khai báo. */
export function orderedSubjects(): OrderedSubject[] {
  return subjects
    .map((s, i) => ({ s, i }))
    .sort(
      (a, b) =>
        TRACK_RANK[trackOf(a.s)] - TRACK_RANK[trackOf(b.s)] ||
        (a.s.order ?? Number.MAX_SAFE_INTEGER) - (b.s.order ?? Number.MAX_SAFE_INTEGER) ||
        a.i - b.i,
    )
    .map(({ s }, idx) => {
      const topicCount = getRoadmap(s.id).topics.length;
      return {
        subject: s,
        no: idx + 1,
        track: trackOf(s),
        topicCount,
        open: s.status === 'available' && topicCount > 0,
      };
    });
}

export function groupByTrack(
  list: OrderedSubject[],
): { track: TrackInfo; items: OrderedSubject[] }[] {
  return TRACKS.map((track) => ({
    track,
    items: list.filter((o) => o.track === track.id),
  })).filter((g) => g.items.length > 0);
}

export function padNo(n: number): string {
  return String(n).padStart(2, '0');
}

/** Chủ đề đầu tiên của chuyên đề mở sớm nhất trên đường học. */
export function firstStart(): { subject: Subject; topic: TopicMeta; isVeryFirst: boolean } | null {
  const list = orderedSubjects();
  const first = list.find((o) => o.open);
  if (!first) return null;
  const topic = getOrderedTopics(first.subject.id)[0];
  if (!topic) return null;
  return { subject: first.subject, topic, isVeryFirst: list[0] === first };
}
