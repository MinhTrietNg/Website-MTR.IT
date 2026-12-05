import { Link } from 'react-router-dom';
import type { ExamKind } from '@/content/practice-types';
import { useTopicsForExam } from '@/content/topicExtras';
import { Reveal } from '@/components/ui/Reveal';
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
    name: 'HSG THPT',
    desc: 'Cấu trúc dữ liệu, đồ thị và quy hoạch động.',
  },
  {
    id: 'voi',
    name: 'HSG Quốc gia (VOI)',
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
    <Reveal as="li" className="exam-path" delay={((no - 1) % 4) as 0 | 1 | 2 | 3}>
      <Link
        to={`/ky-thi/${exam.id}`}
        className="exam-path__card"
        aria-label={`Xem lộ trình ${exam.name}`}
      >
        <span className="exam-path__no" aria-hidden="true">
          {String(no).padStart(2, '0')}
        </span>
        <h3 className="exam-path__name">{exam.name}</h3>
        <p className="exam-path__desc">
          {exam.desc}{' '}
          {topics && topics.length > 0 && <span>{topics.length} chủ đề.</span>}
        </p>
        <span className="exam-path__arrow" aria-hidden="true">
          ↗
        </span>
      </Link>
    </Reveal>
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
