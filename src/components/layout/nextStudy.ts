import { useLocation } from 'react-router-dom';
import { getOrderedTopics, getTopicMeta } from '@/content';
import { subjects } from '@/content/subjects';
import {
  nextTopic,
  readProfile,
  type LearnerProfile,
} from '@/lib/learnerProfile';
import {
  lastVisitHref,
  useAllProgress,
  useLastVisited,
  type LastVisit,
} from '@/lib/progress';
import type { ResumeTarget } from '@/lib/resume';
import { topicKey } from '@/lib/review';
import { orderedSubjects } from '@/lib/taxonomy';

interface TopicRef {
  subjectId: string;
  topicId: string;
}

type ProfileOrder = Pick<LearnerProfile, 'exam' | 'known'>;

export interface NextStudyInput {
  /** Lần học gần nhất (bài và tab), nếu có. */
  last: LastVisit | null;
  /** Chủ đề đã được đánh dấu "Đã học". */
  isDone: (subjectId: string, topicId: string) => boolean;
  /** Chủ đề đang mở trên trang hiện tại: không trỏ nút về chính trang này. */
  current?: TopicRef | null;
  /** Hồ sơ lộ trình: có thì đi theo thứ tự của lộ trình. */
  profile?: ProfileOrder | null;
}

/**
 * Đích chung của nút "Học tiếp" ở header và ở đầu trang "Lộ trình".
 *
 * Mở lại bài học gần nhất nếu bài đó chưa đánh dấu học và không phải trang đang
 * mở; còn lại là chủ đề kế chưa học: theo lộ trình khi có hồ sơ, không thì theo
 * thứ tự chuyên đề rồi chủ đề. Không còn chủ đề nào thì `null`.
 */
export function pickNextStudy({
  last,
  isDone,
  current,
  profile,
}: NextStudyInput): ResumeTarget | null {
  const skip = (s: string, t: string) =>
    isDone(s, t) || (current?.subjectId === s && current.topicId === t);
  const kind = last ? 'resume' : 'start';

  if (last && !skip(last.subjectId, last.topicId)) {
    const meta = getTopicMeta(last.subjectId, last.topicId);
    if (meta)
      return { href: lastVisitHref(last), title: meta.title, kind: 'resume' };
  }

  if (profile) {
    const known = [...profile.known];
    for (const s of subjects) {
      for (const t of getOrderedTopics(s.id)) {
        if (skip(s.id, t.id)) known.push(topicKey(s.id, t.id));
      }
    }
    const n = nextTopic({ exam: profile.exam, known });
    if (n)
      return { href: `/hoc/${n.subjectId}/${n.topicId}`, title: n.title, kind };
  }

  for (const o of orderedSubjects()) {
    if (!o.open) continue;
    const t = getOrderedTopics(o.subject.id).find(
      (x) => !skip(o.subject.id, x.id),
    );
    if (t)
      return { href: `/hoc/${o.subject.id}/${t.id}`, title: t.title, kind };
  }
  return null;
}

/**
 * `pickNextStudy` với dữ liệu của trình duyệt. Không truyền `profile` thì đọc
 * hồ sơ đã lưu.
 */
export function useNextStudy(
  profile?: ProfileOrder | null,
): ResumeTarget | null {
  const last = useLastVisited();
  const getDone = useAllProgress();
  const { pathname } = useLocation();
  // Đường dẫn bài học: /hoc/<chuyên đề>/<chủ đề>[/<tab>]
  const parts = pathname.split('/');
  const current =
    parts[1] === 'hoc' && parts[2] && parts[3]
      ? { subjectId: parts[2], topicId: parts[3] }
      : null;
  return pickNextStudy({
    last,
    isDone: (s, t) => getDone(s).has(t),
    current,
    profile: profile === undefined ? readProfile() : profile,
  });
}
