import { useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EXAMS, findExam } from '@/components/home/ExamPaths';
import Breadcrumb from '@/components/ui/Breadcrumb';
import { getOrderedTopics } from '@/content';
import type { ExamPriority, ExamTopicEntry } from '@/content/practice-types';
import { subjects } from '@/content/subjects';
import { useTopicsForExam } from '@/content/topicExtras';
import { useAllProgress } from '@/lib/progress';
import NotFoundPage from './NotFoundPage';
import './ExamPage.css';

/** Ba nhóm ưu tiên theo thứ tự hiện trên trang. */
const GROUPS: ReadonlyArray<{ priority: ExamPriority; title: string; hint: string }> = [
  {
    priority: 'high',
    title: 'Phải nắm',
    hint: 'Gần như đề nào cũng cần; học trước tiên.',
  },
  {
    priority: 'medium',
    title: 'Nên học',
    hint: 'Hay gặp trong đề; học sau nhóm phải nắm.',
  },
  {
    priority: 'low',
    title: 'Học khi còn thời gian',
    hint: 'Ít gặp hơn; dành cho khi đã vững hai nhóm trên.',
  },
];

/** Chủ đề của một chuyên đề trong một nhóm ưu tiên. */
interface SubjectGroup {
  subjectId: string;
  title: string;
  items: Array<ExamTopicEntry & { title: string }>;
}

const subjectTitle = new Map(subjects.map((s) => [s.id, s.title]));

/** Tên chủ đề theo chuyên đề, dựng một lần cho mỗi chuyên đề cần dùng. */
const topicTitleCache = new Map<string, ReadonlyMap<string, string>>();
function topicTitle(subjectId: string, topicId: string): string {
  let m = topicTitleCache.get(subjectId);
  if (!m) {
    m = new Map(getOrderedTopics(subjectId).map((t) => [t.id, t.title]));
    topicTitleCache.set(subjectId, m);
  }
  return m.get(topicId) ?? topicId;
}

/** Gom chủ đề theo chuyên đề, giữ thứ tự xuất hiện (thứ tự chuyên đề, thứ tự học). */
function groupBySubject(entries: readonly ExamTopicEntry[]): SubjectGroup[] {
  const out = new Map<string, SubjectGroup>();
  for (const e of entries) {
    let g = out.get(e.subjectId);
    if (!g) {
      g = {
        subjectId: e.subjectId,
        title: subjectTitle.get(e.subjectId) ?? e.subjectId,
        items: [],
      };
      out.set(e.subjectId, g);
    }
    g.items.push({ ...e, title: topicTitle(e.subjectId, e.topicId) });
  }
  return [...out.values()];
}

/** Số giờ dạng tiếng Việt: tối đa một chữ số thập phân, dấu phẩy thập phân. */
function formatHours(h: number): string {
  return (Math.round(h * 10) / 10).toLocaleString('vi-VN');
}

/**
 * Trang "Lộ trình theo kỳ thi": các chủ đề cần cho một kỳ thi, chia ba nhóm
 * ưu tiên, trong mỗi nhóm gom theo chuyên đề.
 */
export default function ExamPage() {
  const { examId } = useParams();
  const exam = findExam(examId);
  const topics = useTopicsForExam(exam?.id ?? 'hsg9');
  const doneOf = useAllProgress();

  useEffect(() => {
    if (!exam) return;
    // Trả lại tiêu đề cũ khi rời trang, vì các trang khác không tự đặt tiêu đề.
    const prev = document.title;
    document.title = `Lộ trình ${exam.name} · MTR.IT`;
    return () => {
      document.title = prev;
    };
  }, [exam]);

  const groups = useMemo(
    () =>
      topics
        ? GROUPS.map((g) => ({
            ...g,
            subjects: groupBySubject(topics.filter((t) => t.priority === g.priority)),
          })).filter((g) => g.subjects.length > 0)
        : [],
    [topics],
  );

  if (!exam) return <NotFoundPage />;

  const totalHours = topics?.reduce((s, t) => s + t.estimatedHours, 0) ?? 0;

  return (
    <div className="container ep">
      <header className="ep-head">
        <Breadcrumb items={[{ label: 'Trang chủ', to: '/' }, { label: exam.name }]} />
        <h1 className="ep-title">Lộ trình {exam.name}</h1>
        <p className="ep-lead">{exam.desc}</p>
        <nav className="ep-tabs" aria-label="Chọn kỳ thi">
          <ul className="ep-tabs__list">
            {EXAMS.map((e) => (
              <li key={e.id}>
                <Link
                  to={`/ky-thi/${e.id}`}
                  className="ep-tab"
                  aria-current={e.id === exam.id ? 'page' : undefined}
                >
                  {e.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      {topics === undefined ? (
        <p className="ep-status" role="status">
          Đang tải danh sách chủ đề…
        </p>
      ) : topics.length === 0 ? (
        <p className="ep-status">Chưa có chủ đề nào được gắn cho kỳ thi này.</p>
      ) : (
        <>
          <p className="ep-total">
            <strong>{topics.length}</strong> chủ đề · ~{Math.round(totalHours)} giờ
          </p>
          {groups.map((g) => {
            const headingId = `ep-${g.priority}`;
            const count = g.subjects.reduce((n, s) => n + s.items.length, 0);
            return (
              <section
                key={g.priority}
                className="ep-section"
                aria-labelledby={headingId}
              >
                <div className="ep-section__head">
                  <h2 id={headingId} className="ep-h2">
                    {g.title} <span className="ep-h2__count">({count} chủ đề)</span>
                  </h2>
                  <p className="ep-hint">{g.hint}</p>
                </div>
                {g.subjects.map((s) => {
                  const done = doneOf(s.subjectId);
                  return (
                    <div key={s.subjectId} className="ep-subject">
                      <h3 className="ep-h3">
                        <Link to={`/hoc/${s.subjectId}`} className="ep-subject__link">
                          {s.title}
                        </Link>
                      </h3>
                      <ul className="ep-topics">
                        {s.items.map((t) => {
                          const isDone = done.has(t.topicId);
                          return (
                            <li key={t.topicId} className="ep-topic">
                              <Link
                                to={`/hoc/${t.subjectId}/${t.topicId}`}
                                className="ep-topic__link"
                              >
                                {t.title}
                              </Link>
                              <span className="ep-topic__meta">
                                {isDone && <span className="ep-done">Đã học</span>}
                                <span className="ep-topic__hours">
                                  {formatHours(t.estimatedHours)} giờ
                                </span>
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}
