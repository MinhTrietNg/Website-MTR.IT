export const SPEEDS = [0.5, 1, 2] as const;
export type Speed = (typeof SPEEDS)[number];

export interface ControlsProps {
  index: number;
  total: number;
  playing: boolean;
  speed: Speed;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onReset: () => void;
  onSeek: (i: number) => void;
  onSpeed: (s: Speed) => void;
}

/** Thanh điều khiển phát, tua và tốc độ. */
export default function Controls(p: ControlsProps) {
  const atEnd = p.index >= p.total - 1;
  const playLabel = p.playing ? 'Tạm dừng' : atEnd ? 'Chạy lại' : p.index === 0 ? 'Start' : 'Tiếp tục';
  return (
    <div className="viz-controls" role="group" aria-label="Điều khiển mô phỏng">
      <div className="viz-controls__buttons">
        <button
          type="button"
          className="viz-btn"
          onClick={p.onReset}
          disabled={p.index === 0}
          aria-label="Về bước đầu (Home)"
          title="Về đầu (Home)"
        >
          <span aria-hidden="true">⏮</span>
        </button>
        <button
          type="button"
          className="viz-btn"
          onClick={p.onPrev}
          disabled={p.index === 0}
          aria-label="Bước trước (mũi tên trái)"
          title="Bước trước (←)"
        >
          <span aria-hidden="true">◀</span>
        </button>
        <button
          type="button"
          className="viz-btn viz-btn--primary"
          onClick={p.onTogglePlay}
          aria-label={`${playLabel} (phím cách)`}
          aria-pressed={p.playing}
        >
          <span aria-hidden="true">{p.playing ? '❚❚' : '▶'}</span>
          <span>{playLabel}</span>
        </button>
        <button
          type="button"
          className="viz-btn"
          onClick={p.onNext}
          disabled={atEnd}
          aria-label="Bước sau (mũi tên phải)"
          title="Bước sau (→)"
        >
          <span aria-hidden="true">▶</span>
        </button>
      </div>

      <label className="viz-controls__seek">
        <span className="viz-controls__count">
          Bước {p.index + 1} / {p.total}
        </span>
        <input
          type="range"
          min={0}
          max={Math.max(0, p.total - 1)}
          value={p.index}
          onChange={(e) => p.onSeek(Number(e.target.value))}
          aria-label="Chọn bước"
          aria-valuetext={`Bước ${p.index + 1} trên ${p.total}`}
        />
      </label>

      <div className="viz-controls__speed" role="radiogroup" aria-label="Tốc độ phát">
        {SPEEDS.map((s) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={p.speed === s}
            className={`viz-chip${p.speed === s ? ' viz-chip--on' : ''}`}
            onClick={() => p.onSpeed(s)}
          >
            {s}×
          </button>
        ))}
      </div>
    </div>
  );
}
