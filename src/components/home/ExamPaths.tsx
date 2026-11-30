import { useMemo } from 'react';
import { getRoadmap } from '@/content';
import Button from '@/components/ui/Button';
import { inferLevel, orderedSubjects, type LevelId, type TrackId } from '@/lib/taxonomy';
import './ExamPaths.css';

interface ExamInfo {
  level: LevelId;
  name: string;
  desc: string;
  /** Track của chuyên đề nên mở đầu cho kỳ thi này. */
  track: TrackId;
}

const EXAMS: ExamInfo[] = [
  {
    level: 'thcs',
    name: 'HSG lớp 9',
    desc: 'C++ cơ bản và các kỹ thuật nền tảng.',
    track: 'foundation',
  },
  {
    level: 'thpt',
    name: 'HSG lớp 12',
    desc: 'Cấu trúc dữ liệu, đồ thị và quy hoạch động.',
    track: 'core',
  },
  {
    level: 'voi',
    name: 'Học sinh giỏi Quốc gia',
    desc: 'Các chủ đề khó cho vòng thi Quốc gia.',
    track: 'advanced',
  },
];

/**
 * Lối vào theo kỳ thi. Chưa có trang lộ trình riêng cho từng kỳ thi nên mỗi
 * lối vào dẫn tới chuyên đề mở đầu phù hợp nhất; số chủ đề đếm theo mức thi.
 */
export default function ExamPaths() {
  const rows = useMemo(() => {
    const open = orderedSubjects().filter((o) => o.open);
    return EXAMS.map((e) => {
      const count = open.reduce(
        (n, o) =>
          n + getRoadmap(o.subject.id).topics.filter((t) => inferLevel(t) === e.level).length,
        0,
      );
      const start = open.find((o) => o.track === e.track) ?? open[0];
      return { ...e, count, start };
    }).filter((r) => r.start);
  }, []);

  if (rows.length === 0) return null;

  return (
    <ol className="exam-paths">
      {rows.map((r, i) => (
        <li key={r.level} className="exam-path">
          <span className="exam-path__no" aria-hidden="true">
            {i + 1}
          </span>
          <div className="exam-path__text">
            <h3 className="exam-path__name">{r.name}</h3>
            <p className="exam-path__desc">
              {r.desc} {r.count > 0 && <span>{r.count} chủ đề ở mức này.</span>}
            </p>
          </div>
          {r.start && (
            <Button to={`/hoc/${r.start.subject.id}`} variant="secondary"
              className="exam-path__go">
              <span className="exam-path__go-label">Bắt đầu: {r.start.subject.title}</span>
            </Button>
          )}
        </li>
      ))}
    </ol>
  );
}
