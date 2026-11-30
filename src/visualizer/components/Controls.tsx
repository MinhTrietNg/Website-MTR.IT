import type { CSSProperties, ReactNode } from 'react';

export const SPEEDS = [0.5, 1, 2] as const;
export type Speed = (typeof SPEEDS)[number];

export interface ControlsProps {
  index: number;
  total: number;
  playing: boolean;
  speed: Speed;
  legendOpen: boolean;
  focused: boolean;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onReset: () => void;
  onSeek: (i: number) => void;
  onSpeed: (s: Speed) => void;
  onToggleLegend: () => void;
  onToggleFocus: () => void;
  /** Nút chế độ "Đoán trước"; bỏ trống khi trace không có câu hỏi nào. */
  predict?: {
    on: boolean;
    correct: number;
    answered: number;
    onToggle: () => void;
  };
  /** Nút "Dữ liệu của em"; bỏ trống khi mô phỏng không cho nhập dữ liệu. */
  input?: {
    open: boolean;
    /** Đang chạy với dữ liệu riêng (không phải dữ liệu mẫu). */
    custom: boolean;
    onToggle: () => void;
    /** id của bảng nhập, cho `aria-controls`. */
    panelId: string;
  };
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg className="viz-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

const I = {
  first: (
    <Icon>
      <rect x="2.5" y="3" width="1.8" height="10" rx="0.6" fill="currentColor" />
      <path d="M13.5 3.2v9.6L5.6 8z" fill="currentColor" />
    </Icon>
  ),
  prev: (
    <Icon>
      <path d="M12 3.2v9.6L4.2 8z" fill="currentColor" />
    </Icon>
  ),
  play: (
    <Icon>
      <path d="M4.5 2.8v10.4L13 8z" fill="currentColor" />
    </Icon>
  ),
  pause: (
    <Icon>
      <rect x="3.5" y="2.8" width="3" height="10.4" rx="0.8" fill="currentColor" />
      <rect x="9.5" y="2.8" width="3" height="10.4" rx="0.8" fill="currentColor" />
    </Icon>
  ),
  replay: (
    <Icon>
      <path
        d="M3.2 8a4.8 4.8 0 1 0 1.5-3.5M3 2.5v2.8h2.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Icon>
  ),
  next: (
    <Icon>
      <path d="M2.8 3.2v9.6L10.6 8z" fill="currentColor" />
      <rect x="11.6" y="3" width="1.8" height="10" rx="0.6" fill="currentColor" />
    </Icon>
  ),
  legend: (
    <Icon>
      <circle cx="4" cy="4.5" r="1.8" fill="currentColor" />
      <circle cx="4" cy="11.5" r="1.8" fill="currentColor" />
      <rect x="7.5" y="3.7" width="6" height="1.6" rx="0.8" fill="currentColor" />
      <rect x="7.5" y="10.7" width="6" height="1.6" rx="0.8" fill="currentColor" />
    </Icon>
  ),
  expand: (
    <Icon>
      <path
        d="M2.8 6V2.8H6M10 2.8h3.2V6M13.2 10v3.2H10M6 13.2H2.8V10"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Icon>
  ),
  predict: (
    <Icon>
      <path
        d="M5.6 5.8a2.5 2.5 0 1 1 3.3 2.4c-.6.2-.9.7-.9 1.3v.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="13" r="1.1" fill="currentColor" />
    </Icon>
  ),
  data: (
    <Icon>
      <path
        d="M2.8 4.2h10.4M2.8 8h6.4M2.8 11.8h4.4M11.4 9.4l2 2-3.4 3.4H8v-2z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Icon>
  ),
  collapse: (
    <Icon>
      <path
        d="M6 2.8V6H2.8M13.2 6H10V2.8M10 13.2V10h3.2M2.8 10H6v3.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Icon>
  ),
};

/** Thanh điều khiển dính đáy player: phát, tua, tốc độ, chú giải, tập trung. */
export default function Controls(p: ControlsProps) {
  const atEnd = p.index >= p.total - 1;
  const playLabel = p.playing ? 'Tạm dừng' : atEnd ? 'Chạy lại' : p.index === 0 ? 'Chạy' : 'Tiếp tục';
  const playIcon = p.playing ? I.pause : atEnd ? I.replay : I.play;
  const pct = p.total > 1 ? (p.index / (p.total - 1)) * 100 : 0;
  return (
    <div className="viz-controls" role="group" aria-label="Điều khiển mô phỏng">
      <div className="viz-controls__buttons">
        <button
          type="button"
          className="viz-btn viz-btn--icon viz-hide-sm"
          onClick={p.onReset}
          disabled={p.index === 0}
          aria-label="Về bước đầu (Home)"
          title="Về bước đầu (Home)"
        >
          {I.first}
        </button>
        <button
          type="button"
          className="viz-btn viz-btn--icon"
          onClick={p.onPrev}
          disabled={p.index === 0}
          aria-label="Bước trước (mũi tên trái)"
          title="Bước trước (←)"
        >
          {I.prev}
        </button>
        <button
          type="button"
          className="viz-btn viz-btn--primary"
          onClick={p.onTogglePlay}
          aria-label={`${playLabel} (phím cách)`}
          title={`${playLabel} (phím cách)`}
        >
          {playIcon}
          <span>{playLabel}</span>
        </button>
        <button
          type="button"
          className="viz-btn viz-btn--icon"
          onClick={p.onNext}
          disabled={atEnd}
          aria-label="Bước sau (mũi tên phải)"
          title="Bước sau (→)"
        >
          {I.next}
        </button>
      </div>

      <input
        className="viz-seek"
        type="range"
        min={0}
        max={Math.max(0, p.total - 1)}
        value={p.index}
        onChange={(e) => p.onSeek(Number(e.target.value))}
        aria-label="Chọn bước"
        aria-valuetext={`Bước ${p.index + 1} trên ${p.total}`}
        style={{ '--pct': `${pct}%` } as CSSProperties}
      />
      <span className="viz-controls__count viz-hide-sm" aria-hidden="true">
        {p.index + 1}/{p.total}
      </span>

      <div className="viz-controls__speed viz-hide-sm" role="radiogroup" aria-label="Tốc độ phát">
        {SPEEDS.map((s) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={p.speed === s}
            aria-label={`Tốc độ ${s} lần`}
            className={`viz-chip${p.speed === s ? ' viz-chip--on' : ''}`}
            onClick={() => p.onSpeed(s)}
          >
            {s}×
          </button>
        ))}
      </div>

      <div className="viz-controls__tools">
        {p.input && (
          <button
            type="button"
            className={`viz-btn viz-controls__input${p.input.custom ? ' viz-controls__input--custom' : ''}`}
            onClick={p.input.onToggle}
            aria-expanded={p.input.open}
            aria-controls={p.input.panelId}
            aria-label={p.input.custom ? 'Dữ liệu của em (đang chạy dữ liệu riêng)' : 'Dữ liệu của em'}
            title={p.input.custom ? 'Dữ liệu của em: đang chạy dữ liệu riêng' : 'Nhập dữ liệu của em'}
          >
            {I.data}
            <span className="viz-hide-sm">Dữ liệu của em</span>
          </button>
        )}
        {p.predict && (
          <button
            type="button"
            className="viz-btn viz-btn--icon"
            onClick={p.predict.onToggle}
            aria-pressed={p.predict.on}
            aria-label={
              p.predict.on
                ? `Tắt chế độ đoán trước (đoán đúng ${p.predict.correct}/${p.predict.answered})`
                : 'Bật chế độ đoán trước: hỏi trước khi hiện bước kế'
            }
            title={p.predict.on ? 'Đoán trước: đang bật' : 'Đoán trước: đang tắt'}
          >
            {I.predict}
          </button>
        )}
        <button
          type="button"
          className="viz-btn viz-btn--icon viz-hide-sm"
          onClick={p.onToggleLegend}
          aria-pressed={p.legendOpen}
          aria-label={p.legendOpen ? 'Ẩn chú giải' : 'Hiện chú giải'}
          title={p.legendOpen ? 'Ẩn chú giải' : 'Hiện chú giải'}
        >
          {I.legend}
        </button>
        <button
          type="button"
          className="viz-btn viz-btn--icon"
          onClick={p.onToggleFocus}
          aria-pressed={p.focused}
          aria-label={p.focused ? 'Thoát chế độ tập trung (Esc)' : 'Chế độ tập trung (F)'}
          title={p.focused ? 'Thoát tập trung (Esc)' : 'Tập trung (F)'}
        >
          {p.focused ? I.collapse : I.expand}
        </button>
      </div>
    </div>
  );
}
