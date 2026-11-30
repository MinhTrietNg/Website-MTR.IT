import { useEffect, useRef } from 'react';
import type { KeyboardEvent } from 'react';
import InlineText from '@/components/topic/InlineText';
import type { StepPrediction } from '../types';

export interface PredictPromptProps {
  prediction: StepPrediction;
  /** Số thứ tự (từ 1) của bước sắp hiện. */
  stepNo: number;
  /** Lựa chọn đã bấm; null khi chưa trả lời. */
  choice: number | null;
  /** Giải thích dự phòng khi câu hỏi không có `explain` (mô tả của bước). */
  fallbackExplain: string;
  correct: number;
  answered: number;
  onChoose: (i: number) => void;
  onSkip: () => void;
  onReveal: () => void;
}

/** Thẻ "đoán bước kế" đặt trong ô lời dẫn, thay cho mô tả bước khi đang hỏi. */
export default function PredictPrompt(p: PredictPromptProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const revealRef = useRef<HTMLButtonElement>(null);
  const done = p.choice !== null;
  const right = done && p.choice === p.prediction.answer;

  // Thẻ vừa hiện: đưa focus vào thẻ; vừa trả lời: focus nút "Xem bước này".
  useEffect(() => {
    const root = rootRef.current;
    if (done) {
      revealRef.current?.focus({ preventScroll: true });
      // Thẻ thấp hơn nội dung (màn hẹp): cuộn xuống cuối để kết quả và lời giải thích
      // hiện ngay trên hàng nút, câu hỏi đã đọc thì trôi lên trên.
      if (root) root.scrollTop = root.scrollHeight;
    } else {
      root?.focus({ preventScroll: true });
      if (root) root.scrollTop = 0;
    }
  }, [done, p.stepNo]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (done || e.ctrlKey || e.altKey || e.metaKey) return;
    const k = Number(e.key);
    if (Number.isInteger(k) && k >= 1 && k <= p.prediction.choices.length) {
      e.preventDefault();
      e.stopPropagation();
      p.onChoose(k - 1);
    }
  };

  return (
    <div
      ref={rootRef}
      className="viz-predict"
      role="group"
      aria-label={`Đoán trước bước ${p.stepNo}`}
      tabIndex={-1}
      onKeyDown={onKeyDown}
    >
      <p className="viz-predict__q">
        <span className="viz-predict__badge">Đoán bước {p.stepNo}</span>
        <InlineText text={p.prediction.prompt} />
      </p>
      <div className="viz-predict__choices">
        {p.prediction.choices.map((c, i) => {
          const isAns = i === p.prediction.answer;
          const picked = i === p.choice;
          // Chưa trả lời: chip phím tắt (kiểu phím bấm, nhỏ và mờ) để không lẫn với giá trị
          // khi đáp án cũng là số; đã trả lời: dấu ✓/×. Ô dấu luôn chiếm chỗ cố định để
          // bề ngang nút (và số hàng lựa chọn) không đổi khi bấm đáp án.
          const mark = done ? (isAns ? '✓' : picked ? '×' : '') : String(i + 1);
          const markCls = done ? 'viz-predict__mark' : 'viz-predict__mark viz-predict__key';
          const state = done ? (isAns ? ' viz-predict__choice--right' : picked ? ' viz-predict__choice--wrong' : '') : '';
          return (
            <button
              key={i}
              type="button"
              className={`viz-predict__choice${state}`}
              disabled={done}
              aria-label={done ? undefined : `Lựa chọn ${i + 1}`}
              onClick={() => p.onChoose(i)}
            >
              <span className={markCls} aria-hidden="true" title={done ? undefined : `Phím ${mark}`}>
                {mark}
              </span>
              <span className="viz-predict__val">
                <InlineText text={c} />
                {done && isAns && <span className="viz-sr"> (đáp án đúng)</span>}
                {done && picked && !isAns && <span className="viz-sr"> (lựa chọn của em, chưa đúng)</span>}
              </span>
            </button>
          );
        })}
        {/* Đã trả lời: giữ chỗ nút "Bỏ qua" (ẩn) để hàng lựa chọn không xuống dòng khác đi. */}
        <button
          type="button"
          className={`viz-btn viz-predict__skip${done ? ' viz-predict__skip--off' : ''}`}
          onClick={p.onSkip}
          aria-hidden={done ? true : undefined}
          tabIndex={done ? -1 : undefined}
          disabled={done}
        >
          Bỏ qua
        </button>
      </div>
      {/* Vùng kết quả luôn chiếm chỗ cố định (trước và sau khi trả lời) để thẻ không đổi
          chiều cao và cảnh không co giãn; giải thích dài thì cuộn trong vùng này. */}
      <div className="viz-predict__result" aria-live="polite">
        {done ? (
          <>
            <p className={`viz-predict__verdict${right ? ' viz-predict__verdict--right' : ' viz-predict__verdict--wrong'}`}>
              {right ? '✓ Đúng rồi.' : '× Chưa đúng.'}
            </p>
            <p className="viz-predict__explain">
              <InlineText text={p.prediction.explain ?? p.fallbackExplain} />
            </p>
          </>
        ) : (
          <p className="viz-predict__wait">Chọn một đáp án để xem giải thích.</p>
        )}
      </div>
      <div className="viz-predict__actions">
        <span className="viz-predict__score">
          Đoán đúng {p.correct}/{p.answered}
        </span>
        {done && (
          <button ref={revealRef} type="button" className="viz-btn viz-btn--primary viz-predict__go" onClick={p.onReveal}>
            Xem bước này
          </button>
        )}
      </div>
    </div>
  );
}
