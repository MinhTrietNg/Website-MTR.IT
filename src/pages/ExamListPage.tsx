import { Link } from 'react-router-dom';
import { listExamIds } from '@/content/exams';
import './ExamProblemPage.css';

/** Tên hiển thị tạm từ id file (đầy đủ tiêu đề nằm trong file, nạp lười). */
const prettyId = (id: string): string => id.replace(/-/g, ' ');

/** Trang danh sách kho đề: `/de-thi`. */
export default function ExamListPage() {
  const ids = listExamIds();
  return (
    <div className="xp container">
      <header className="xp-head">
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
            <li key={id}>
              <Link to={`/de-thi/${id}`}>{prettyId(id)}</Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
