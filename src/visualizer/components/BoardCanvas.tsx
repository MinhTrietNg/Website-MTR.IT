import { useEffect, useMemo, useRef } from 'react';
import type { CSSProperties } from 'react';
import type { BoardPointer, BoardRow, BoardView, CellState } from '../types';
import { useElementSize } from '../hooks';

export interface BoardCanvasProps {
  /** Bảng của mọi bước, để giữ bố cục (số cột, làn con trỏ, thang cột) ổn định. */
  boards: (BoardView | undefined)[];
  index: number;
  reducedMotion: boolean;
  /** Dải phụ dưới cảnh đồ thị: ô nhỏ hơn, chiều cao theo nội dung. */
  compact?: boolean;
}

export const CELL_TEXT: Record<CellState, string> = {
  default: 'Chưa xét',
  active: 'Đang xử lý',
  compare: 'Đang so sánh',
  swap: 'Vừa đổi/ghi',
  window: 'Trong đoạn xét',
  selected: 'Được chọn',
  sorted: 'Đã chốt',
  highlight: 'Nhấn mạnh',
  muted: 'Đã loại',
};

/* Số đo (px) — khớp với biến trong visualizer.css. */
const GAP = 4;
const CELL_MIN = 22;
const CELL_MAX = 56;
const LABEL_W = 56;
const COL_LABEL_H = 20;
const LANE_H = 22;
const LANE_STEP = 18;
const PAD = 12;

/** Ước lượng bề ngang chip con trỏ (mono 12px). */
function chipWidth(label: string): number {
  return Math.ceil(label.length * 7.3) + 10;
}

/**
 * Xếp con trỏ vào các tầng để chip không chồng nhau: tầng 0 sát hàng,
 * con trỏ trùng/kề nhau mà chip rộng hơn ô thì xuống tầng dưới.
 */
function layoutPointers(pointers: BoardPointer[], cell: number): Map<string, number> {
  const sorted = [...pointers].sort((a, b) => a.index - b.index || a.label.localeCompare(b.label));
  const levelEnds: number[] = [];
  const out = new Map<string, number>();
  for (const p of sorted) {
    const cx = p.index * (cell + GAP) + cell / 2;
    const w = chipWidth(p.label);
    const left = cx - w / 2;
    let lv = levelEnds.findIndex((end) => end + 2 <= left);
    if (lv === -1) {
      lv = levelEnds.length;
      levelEnds.push(0);
    }
    levelEnds[lv] = left + w;
    out.set(p.label, lv);
  }
  return out;
}

function pointerTone(label: string): string {
  const k = label.toLowerCase();
  if (['l', 'i', 'lo', 'left', 'start', 'u'].includes(k)) return 'lo';
  if (['r', 'j', 'hi', 'right', 'end', 'v'].includes(k)) return 'hi';
  if (['mid', 'm', 'k', 'p'].includes(k)) return 'mid';
  return 'other';
}

function numeric(v: string): number | null {
  const t = v.trim();
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/** Cảnh chính dạng mảng / bảng: ô, nhãn cột, nhãn hàng, con trỏ và cột cao. */
export default function BoardCanvas({ boards, index, reducedMotion, compact = false }: BoardCanvasProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const size = useElementSize(scrollRef);
  const board = boards[index];

  // Bố cục cố định suy ra từ toàn bộ trace.
  const shape = useMemo(() => {
    let cols = 0;
    let rows = 0;
    let hasLabel = false;
    let hasColLabels = false;
    let hasCaption = false;
    const barsMax: number[] = [];
    const isBars: boolean[] = [];
    for (const b of boards) {
      if (!b) continue;
      rows = Math.max(rows, b.rows.length);
      if (b.colLabels && b.colLabels.length > 0) {
        hasColLabels = true;
        cols = Math.max(cols, b.colLabels.length);
      }
      if (b.caption) hasCaption = true;
      b.rows.forEach((r, ri) => {
        cols = Math.max(cols, r.cells.length);
        if (r.label) hasLabel = true;
        if (r.display === 'bars') {
          isBars[ri] = true;
          for (const c of r.cells) {
            const n = numeric(c.value);
            if (n !== null) barsMax[ri] = Math.max(barsMax[ri] ?? 0, Math.abs(n));
          }
        }
      });
    }
    return { cols, rows, hasLabel, hasColLabels, hasCaption, barsMax, isBars };
  }, [boards]);

  const labelW = shape.hasLabel ? LABEL_W : 0;
  const n = Math.max(1, shape.cols);
  const avail = Math.max(0, size.width - 2 * PAD - labelW);
  const cellMax = compact ? 40 : CELL_MAX;
  const cellW = Math.floor((avail + GAP) / n) - GAP;

  // Số tầng con trỏ lớn nhất của mỗi hàng qua mọi bước (giữ chiều cao làn ổn định).
  // Tính với cỡ ô theo bề ngang; chênh lệch nhỏ khi ô co theo chiều cao là chấp nhận được.
  const laneLevels = useMemo(() => {
    const levels: number[] = [];
    const c = Math.max(CELL_MIN, Math.min(cellMax, cellW));
    for (const b of boards) {
      b?.rows.forEach((r, ri) => {
        if (!r.pointers || r.pointers.length === 0) return;
        const lv = layoutPointers(r.pointers, c);
        const max = Math.max(...lv.values()) + 1;
        levels[ri] = Math.max(levels[ri] ?? 0, max);
      });
    }
    return levels;
  }, [boards, cellW, cellMax]);

  // Co ô theo cả chiều cao: toàn bảng vừa khung nếu có thể (tối thiểu CELL_MIN).
  let cellH = Infinity;
  if (!compact && size.height > 0) {
    let fixed = 2 * PAD + (shape.hasColLabels ? COL_LABEL_H + GAP : 0);
    let cellRows = 0;
    for (let ri = 0; ri < shape.rows; ri++) {
      const lanes = laneLevels[ri] ?? 0;
      fixed += lanes > 0 ? LANE_H + (lanes - 1) * LANE_STEP : 0;
      fixed += GAP;
      if (shape.isBars[ri]) fixed += 18 + 64;
      else cellRows++;
    }
    if (cellRows > 0) cellH = Math.floor((size.height - fixed) / cellRows);
  }
  const cell = Math.max(CELL_MIN, Math.min(cellMax, cellW, cellH));

  // Chiều cao vùng cột (bars) lấp phần còn lại của khung.
  const barsCount = shape.isBars.filter(Boolean).length;
  let fixedH = 2 * PAD + (shape.hasColLabels ? COL_LABEL_H + GAP : 0);
  for (let ri = 0; ri < shape.rows; ri++) {
    const lanes = laneLevels[ri] ?? 0;
    fixedH += lanes > 0 ? LANE_H + (lanes - 1) * LANE_STEP : 0;
    fixedH += shape.isBars[ri] ? 18 : cell;
    fixedH += GAP;
  }
  const barArea =
    barsCount === 0
      ? 0
      : compact
        ? 64
        : Math.max(64, Math.min(320, (size.height - fixedH) / barsCount));

  // Giữ ô đang xử lý / con trỏ đầu tiên trong tầm nhìn, chỉ cuộn bên trong cảnh.
  useEffect(() => {
    const box = scrollRef.current;
    if (!box) return;
    const el =
      box.querySelector<HTMLElement>('.viz-bcell--active, .viz-bcell--swap, .viz-bcell--compare') ??
      box.querySelector<HTMLElement>('.viz-ptr');
    if (!el) return;
    const b = box.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const stickyL = labelW + PAD;
    const stickyT = shape.hasColLabels ? COL_LABEL_H + PAD : PAD;
    let dx = 0;
    let dy = 0;
    if (r.left < b.left + stickyL) dx = r.left - b.left - stickyL - 8;
    else if (r.right > b.right) dx = r.right - b.right + 8;
    if (r.top < b.top + stickyT) dy = r.top - b.top - stickyT - 8;
    else if (r.bottom > b.bottom) dy = r.bottom - b.bottom + 8;
    if (dx !== 0 || dy !== 0) {
      box.scrollBy({ left: dx, top: dy, behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  }, [index, labelW, shape.hasColLabels, reducedMotion]);

  const style = {
    '--cell-size': `${cell}px`,
    '--cell-gap': `${GAP}px`,
    '--label-w': `${labelW}px`,
    '--cols': n,
  } as CSSProperties;

  const fontSmall = cell < 34;

  return (
    <div className={`viz-board${compact ? ' viz-board--compact' : ''}`} style={style}>
      {shape.hasCaption && (
        <p className="viz-board__caption" aria-live="off">
          {board?.caption ?? ''}
        </p>
      )}
      <div
        className="viz-board__scroll"
        ref={scrollRef}
        tabIndex={0}
        role="group"
        aria-label="Bảng dữ liệu của bước hiện tại"
      >
        <div className={`viz-board__inner${fontSmall ? ' viz-board__inner--small' : ''}`}>
          {shape.hasColLabels && (
            <div className="viz-board__cols" aria-hidden="true">
              {labelW > 0 && <span className="viz-board__corner" />}
              {Array.from({ length: n }, (_, ci) => (
                <span key={ci} className="viz-board__col">
                  {board?.colLabels?.[ci] ?? ''}
                </span>
              ))}
            </div>
          )}
          {Array.from({ length: shape.rows }, (_, ri) => (
            <RowView
              key={ri}
              row={board?.rows[ri]}
              cols={n}
              cell={cell}
              labelW={labelW}
              lanes={laneLevels[ri] ?? 0}
              bars={shape.isBars[ri] === true}
              barMax={shape.barsMax[ri] ?? 0}
              barArea={barArea}
              colLabels={board?.colLabels}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

interface RowViewProps {
  row: BoardRow | undefined;
  cols: number;
  cell: number;
  labelW: number;
  lanes: number;
  bars: boolean;
  barMax: number;
  barArea: number;
  colLabels?: string[];
}

function RowView({ row, cols, cell, labelW, lanes, bars, barMax, barArea, colLabels }: RowViewProps) {
  const name = row?.label ?? '';
  const levels = useMemo(
    () => (row?.pointers ? layoutPointers(row.pointers, cell) : new Map<string, number>()),
    [row?.pointers, cell],
  );
  const laneH = lanes > 0 ? LANE_H + (lanes - 1) * LANE_STEP : 0;

  return (
    <div className="viz-board__rowwrap">
      <div className={`viz-board__row${bars ? ' viz-board__row--bars' : ''}`} role="list" aria-label={name ? `Hàng ${name}` : 'Hàng'}>
        {labelW > 0 && (
          <span className="viz-board__rowlabel" title={name}>
            {name}
          </span>
        )}
        {Array.from({ length: cols }, (_, ci) => {
          const c = row?.cells[ci];
          if (!c) return <span key={ci} className="viz-bcell viz-bcell--empty" aria-hidden="true" />;
          const st = c.state ?? 'default';
          const idx = colLabels?.[ci] ?? String(ci);
          const label = `${name ? `${name}[${idx}]` : `ô ${idx}`} = ${c.value}, ${CELL_TEXT[st].toLowerCase()}`;
          if (bars) {
            const v = numeric(c.value);
            const ratio = v === null || barMax === 0 ? 0.5 : Math.abs(v) / barMax;
            const h = Math.max(4, Math.round(ratio * barArea));
            return (
              <span key={ci} role="listitem" className={`viz-bbar viz-bcell--${st}`} aria-label={label} style={{ height: barArea + 18 }}>
                <span className="viz-bbar__val">{c.value}</span>
                <span className="viz-bbar__bar" style={{ height: h }} />
              </span>
            );
          }
          return (
            <span key={ci} role="listitem" className={`viz-bcell viz-bcell--${st}`} aria-label={label}>
              {c.value}
            </span>
          );
        })}
      </div>
      {laneH > 0 && (
        <div className="viz-board__lane" style={{ height: laneH, marginLeft: labelW > 0 ? labelW + GAP : 0 }} aria-label="Con trỏ">
          {(row?.pointers ?? []).map((p) => {
            const lv = levels.get(p.label) ?? 0;
            const x = p.index * (cell + GAP) + cell / 2;
            return (
              <span
                key={p.label}
                className={`viz-ptr viz-ptr--${pointerTone(p.label)}`}
                style={{ transform: `translate(${x}px, ${lv * LANE_STEP}px) translateX(-50%)` }}
                aria-label={`Con trỏ ${p.label} ở chỉ số ${p.index}`}
              >
                <span className="viz-ptr__tip" aria-hidden="true" />
                <span className="viz-ptr__chip">{p.label}</span>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
