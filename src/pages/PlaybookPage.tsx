import { useEffect, useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Breadcrumb from '@/components/ui/Breadcrumb';
import InlineText from '@/components/topic/InlineText';
import { matchesPlaybookQuery, usePlaybookList } from '@/content/playbook';
import { padNo } from '@/lib/taxonomy';
import './PlaybookPage.css';

/**
 * Trang "Sổ tay ăn điểm": danh sách các mẫu theo thứ tự học, mỗi thẻ có tên,
 * tóm tắt và dấu hiệu đầu tiên, vì học sinh tra sổ tay theo dấu hiệu trong đề.
 */
export default function PlaybookPage() {
  const list = usePlaybookList();
  const [query, setQuery] = useState('');
  const inputId = useId();
  const hintId = useId();

  useEffect(() => {
    // Trả lại tiêu đề cũ khi rời trang, vì các trang khác không tự đặt tiêu đề.
    const prev = document.title;
    document.title = 'Sổ tay ăn điểm · MTR.IT';
    return () => {
      document.title = prev;
    };
  }, []);

  // Giữ số thứ tự gốc của mẫu kể cả khi đang lọc.
  const numbered = useMemo(
    () => (list ?? []).map((pattern, i) => ({ pattern, no: i + 1 })),
    [list],
  );
  const shown = useMemo(
    () => numbered.filter(({ pattern }) => matchesPlaybookQuery(pattern, query)),
    [numbered, query],
  );
  const filtering = query.trim().length > 0;

  return (
    <div className="container pb">
      <header className="pb-head">
        <Breadcrumb items={[{ label: 'Trang chủ', to: '/' }, { label: 'Sổ tay ăn điểm' }]} />
        <h1 className="pb-title">Sổ tay ăn điểm</h1>
        <p className="pb-lead">
          Đề thi chia điểm theo subtask, và mỗi subtask có ràng buộc riêng. Sổ tay này
          gom những dấu hiệu hay gặp trong ràng buộc và cách giải vừa đủ để lấy điểm
          phần đó, kể cả khi em chưa nghĩ ra lời giải trọn vẹn.
        </p>
        <ol className="pb-steps" aria-label="Dùng sổ tay trong phòng thi">
          <li>
            <strong>Đọc ràng buộc từng subtask</strong>:{' '}
            <InlineText text="$n$ tới đâu, giá trị lớn cỡ nào, có cập nhật hay không." />
          </li>
          <li>
            <strong>Tìm dấu hiệu</strong> khớp với dòng “Khi thấy” của một mẫu bên dưới.
          </li>
          <li>
            <strong>Chọn cách vừa đủ</strong> cho subtask đó, nộp lấy điểm rồi mới nghĩ
            tiếp cho mức sau.
          </li>
        </ol>
      </header>

      <section className="pb-list-section" aria-labelledby="pb-list-title">
        <h2 id="pb-list-title" className="visually-hidden">
          Các mẫu trong sổ tay
        </h2>
        <div className="pb-filter">
          <label htmlFor={inputId} className="pb-filter__label">
            Lọc theo dấu hiệu hoặc tên mẫu
          </label>
          <input
            id={inputId}
            type="search"
            className="pb-filter__input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ví dụ: truy van, n nho, cay"
            aria-describedby={hintId}
            autoComplete="off"
            spellCheck={false}
          />
          <p id={hintId} className="pb-filter__hint" aria-live="polite">
            {list === undefined
              ? 'Đang tải sổ tay…'
              : filtering
                ? `${shown.length} / ${list.length} mẫu khớp. Gõ không dấu cũng được.`
                : `${list.length} mẫu. Gõ không dấu cũng được.`}
          </p>
        </div>

        {list !== undefined && shown.length === 0 && (
          <p className="pb-empty">
            Không có mẫu nào khớp “{query.trim()}”. Thử một từ ngắn hơn, ví dụ “n” hoặc
            “truy vấn”.
          </p>
        )}

        {shown.length > 0 && (
          <ol className="pb-grid">
            {shown.map(({ pattern: p, no }) => (
              <li key={p.id} className="pb-card">
                <span className="pb-card__no" aria-hidden="true">
                  {padNo(no)}
                </span>
                <h3 className="pb-card__title">
                  <Link to={`/so-tay/${p.id}`} className="pb-card__link">
                    <span className="visually-hidden">Mẫu {no}: </span>
                    {p.title}
                  </Link>
                </h3>
                <p className="pb-card__summary">
                  <InlineText text={p.summary} />
                </p>
                {p.signals[0] && (
                  <p className="pb-card__signal">
                    <span className="pb-card__signal-label">Khi thấy:</span>{' '}
                    <InlineText text={p.signals[0]} />
                  </p>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
