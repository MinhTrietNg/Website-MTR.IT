import Button from '@/components/ui/Button';
import type { ExamKind } from '@/content/practice-types';
import { useTopicsForExam } from '@/content/topicExtras';
import './ExamPaths.css';

export interface ExamInfo {
  id: ExamKind;
  name: string;
  desc: string;
}

/** Ba kỳ thi có lộ trình riêng; thứ tự cũng là thứ tự tab trên trang kỳ thi. */
export const EXAMS: readonly ExamInfo[] = [
  {
    id: 'hsg9',
    name: 'HSG lớp 9',
    desc: 'C++ cơ bản và các kỹ thuật nền tảng.',
  },
  {
    id: 'hsg12',
    name: 'HSG lớp 12',
    desc: 'Cấu trúc dữ liệu, đồ thị và quy hoạch động.',
  },
  {
    id: 'voi',
    name: 'Học sinh giỏi Quốc gia',
    desc: 'Các chủ đề khó cho vòng thi Quốc gia.',
  },
];

/** Thông tin kỳ thi theo id; `undefined` nếu id không hợp lệ. */
export function findExam(id: string | undefined): ExamInfo | undefined {
  return EXAMS.find((e) => e.id === id);
}

/** Một lối vào: số chủ đề chỉ hiện khi đã nạp xong dữ liệu kỳ thi. */
function ExamPathItem({ exam, no }: { exam: ExamInfo; no: number }) {
  const topics = useTopicsForExam(exam.id);
  return (
    <li className="exam-path">
      <span className="exam-path__no" aria-hidden="true">
        {no}
      </span>
      <div className="exam-path__text">
        <h3 className="exam-path__name">{exam.name}</h3>
        <p className="exam-path__desc">
          {exam.desc}{' '}
          {topics && topics.length > 0 && <span>{topics.length} chủ đề.</span>}
        </p>
      </div>
      <Button to={`/ky-thi/${exam.id}`} variant="secondary" className="exam-path__go">
        <span className="exam-path__go-label">
          Xem lộ trình<span className="visually-hidden"> {exam.name}</span>
        </span>
      </Button>
    </li>
  );
}

/** Lối vào theo kỳ thi: mỗi kỳ thi dẫn tới trang lộ trình riêng `/ky-thi/<id>`. */
export default function ExamPaths() {
  return (
    <ol className="exam-paths">
      {EXAMS.map((e, i) => (
        <ExamPathItem key={e.id} exam={e} no={i + 1} />
      ))}
    </ol>
  );
}
