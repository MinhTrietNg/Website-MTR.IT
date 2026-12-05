import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Breadcrumb from '@/components/ui/Breadcrumb';
import { listExamIds, loadExam } from '@/content/exams';
import type { ExamProblem } from '@/content/practice-types';
import { examTotal } from '@/lib/examSheet';
import { KIND_LABEL, VERIFY_LABEL } from './ExamProblemPage';
import './ExamProblemPage.css';
import { usePageTitle } from './usePageTitle';

/** Tên hiển thị tạm từ id file, dùng khi bài chưa nạp xong hoặc nạp lỗi. */
const prettyId = (id: string): string => id.replace(/-/g, ' ');

/** Một dòng trong danh sách: nạp lười từng bài, đang nạp thì hiện id. */
function ExamItem({ id }: { id: string }) {
  const [exam, setExam] = useState<ExamProblem | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    void loadExam(id).then((e) => {
      if (alive) setExam(e);
    });
    return () => {
      alive = false;
    };
  }, [id]);

  if (!exam) {
    return (
      <li>
        <Link to={`/de-thi/${id}`}>{prettyId(id)}</Link>
      </li>
    );
  }
  const { contest } = exam;
  const total = examTotal(exam.subtasks, exam.totalPoints);
  return (
    <li>
      <Link to={`/de-thi/${id}`} className="xp-item">
        <span className="xp-item__title">{exam.title}</span>
        <span className="xp-item__meta">
          {KIND_LABEL[contest.kind]} · {contest.year}
          {contest.region ? ` · ${contest.region}` : ''}
        </span>
        <span className="xp-item__meta">
          {exam.subtasks.length} subtask · {total} điểm
        </span>
        <span className={`xp-tag xp-tag--verify is-${exam.verification}`}>
          {VERIFY_LABEL[exam.verification]}
        </span>
      </Link>
    </li>
  );
}

/** Trang danh sách kho đề: `/de-thi`. */
export default function ExamListPage() {
  usePageTitle('Kho đề · MTR.IT');
  const ids = listExamIds();
  return (
    <div className="xp container">
      <header className="xp-head">
        <Breadcrumb items={[{ label: 'Trang chủ', to: '/' }, { label: 'Kho đề' }]} />
        <h1 className="xp-title">Kho đề</h1>
        <p className="xp-muted">
          Mỗi bài có phiếu ước lượng điểm và bậc thang gợi ý theo từng subtask.
        </p>
      </header>
      {ids.length === 0 ? (
        <p>Kho đề đang được soạn.</p>
      ) : (
        <ul className="xp-list">
          {ids.map((id) => (
            <ExamItem key={id} id={id} />
          ))}
        </ul>
      )}
    </div>
  );
}
