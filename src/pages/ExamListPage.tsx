import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Breadcrumb from '@/components/ui/Breadcrumb';
import { listExamIds, loadExam } from '@/content/exams';
import type { ExamKind, ExamProblem } from '@/content/practice-types';
import { examTotal } from '@/lib/examSheet';
import { KIND_LABEL, VERIFY_LABEL } from './ExamProblemPage';
import './ExamProblemPage.css';
import './ExamListPage.css';
import { usePageTitle } from './usePageTitle';

/** Tên hiển thị tạm từ id file, dùng khi bài chưa nạp xong hoặc nạp lỗi. */
const prettyId = (id: string): string => id.replace(/-/g, ' ');

/** Bộ lọc theo kỳ thi; `all` là không lọc. */
type KindFilter = ExamKind | 'all';

/** Một thẻ đề: đang nạp hoặc nạp lỗi thì chỉ hiện id. */
function ExamCard({ id, exam }: { id: string; exam: ExamProblem | null | undefined }) {
  if (!exam) {
    return (
      <li>
        <Link to={`/de-thi/${id}`} className="xl-card">
          <span className="xl-card__title">{prettyId(id)}</span>
        </Link>
      </li>
    );
  }
  const { contest } = exam;
  const total = examTotal(exam.subtasks, exam.totalPoints);
  return (
    <li>
      <Link to={`/de-thi/${id}`} className="xl-card">
        <span className="xl-card__source">
          {KIND_LABEL[contest.kind]} · {contest.year}
          {contest.region ? ` · ${contest.region}` : ''}
        </span>
        <span className="xl-card__title">{exam.title}</span>
        <span className="xl-card__points">
          <span>{exam.subtasks.length} subtask</span>
          <span>{total} điểm</span>
        </span>
        <span className="xl-card__foot">
          <span className={`xp-tag xp-tag--verify is-${exam.verification}`}>
            {VERIFY_LABEL[exam.verification]}
          </span>
          <span className="xl-card__cta">Làm bài</span>
        </span>
      </Link>
    </li>
  );
}

/** Trang danh sách kho đề: `/de-thi`. */
export default function ExamListPage() {
  usePageTitle('Kho đề · MTR.IT');
  const ids = listExamIds();
  const [exams, setExams] = useState<Record<string, ExamProblem | null>>({});
  const [kind, setKind] = useState<KindFilter>('all');

  useEffect(() => {
    let alive = true;
    for (const id of ids) {
      void loadExam(id).then((e) => {
        if (alive) setExams((m) => ({ ...m, [id]: e }));
      });
    }
    return () => {
      alive = false;
    };
    // ids lấy từ danh sách tĩnh, không đổi giữa các lần vẽ.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const kinds = (Object.keys(KIND_LABEL) as ExamKind[]).filter((k) =>
    Object.values(exams).some((e) => e?.contest.kind === k),
  );
  const shown =
    kind === 'all' ? ids : ids.filter((id) => exams[id]?.contest.kind === kind);
  const chips: { key: KindFilter; label: string }[] = [
    { key: 'all', label: 'Tất cả' },
    ...kinds.map((k) => ({ key: k, label: KIND_LABEL[k] })),
  ];

  return (
    <div className="xl container">
      <Breadcrumb items={[{ label: 'Trang chủ', to: '/' }, { label: 'Kho đề' }]} />
      <header className="xl-head">
        <span className="xl-eyebrow">Luyện đề</span>
        <h1 className="xl-title">Kho đề</h1>
        <p className="xl-lead">
          Mỗi bài có bảng subtask. Điền phiếu ước lượng điểm, chốt phiếu rồi mới mở
          bậc thang gợi ý.
        </p>
      </header>
      {ids.length === 0 ? (
        <p className="xl-empty">Kho đề đang được soạn.</p>
      ) : (
        <>
          {kinds.length > 1 && (
            <div className="xl-chips" role="group" aria-label="Lọc theo kỳ thi">
              {chips.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  className="xl-chip"
                  aria-pressed={kind === c.key}
                  onClick={() => setKind(c.key)}
                >
                  {c.label}
                </button>
              ))}
            </div>
          )}
          {shown.length === 0 ? (
            <div className="xl-empty">
              <p>Không có bài nào khớp bộ lọc đã chọn.</p>
              <button type="button" className="xl-chip" onClick={() => setKind('all')}>
                Bỏ bộ lọc
              </button>
            </div>
          ) : (
            <ul className="xl-grid">
              {shown.map((id) => (
                <ExamCard key={id} id={id} exam={exams[id]} />
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
