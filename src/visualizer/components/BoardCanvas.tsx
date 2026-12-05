import { useLayoutEffect, useMemo, useRef } from 'react';
import type { CSSProperties } from 'react';
import type { BoardPointer, BoardRow, BoardView, CellState } from '../types';
import { useElementSize } from '../hooks';
import { BOARD } from '../constants';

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

const {
  gap: GAP,
  cellMin: CELL_MIN,
  cellMax: CELL_MAX,
  labelW: LABEL_W,
  colLabelH: COL_LABEL_H,
  laneH: LANE_H,
  laneStep: LANE_STEP,
  pad: PAD,
} = BOARD;

/** Toạ độ tâm cột theo chỉ số (px, tính từ mép trái vùng ô). */
type ColX = (index: number) => number;

/** Lề dọc và cỡ ô tối thiểu riêng cho khung thấp. */
const PAD_LOW = 4;
const CELL_MIN_LOW = 26;
/** Cỡ ô nhỏ nhất khi co theo bề ngang để tránh cuộn ngang. */
const CELL_MIN_W = 24;

/** Hệ số bề ngang một ký tự mono so với cỡ chữ. */
const MONO_RATIO = 0.62;
/** Bề ngang ước lượng một ký tự mono 12px (nhãn hàng, nhãn cột, chip). */
const LABEL_CH = 7.3;
/** Nhãn cột được nới cột tới mức này; dài hơn thì xuống hai dòng. */
const COL_LABEL_W_MAX = 96;
/** Chiều cao hàng nhãn cột khi có nhãn phải xuống hai dòng. */
const COL_LABEL_H2 = 32;

/** Bề ngang cần để nhãn (mono 12px) nằm trên một dòng. */
function labelWidth(chars: number): number {
  return Math.ceil(chars * LABEL_CH) + 6;
}

/** Chữ hiển thị của con trỏ khi gộp vào nhãn hàng, ví dụ "j=3". */
function inlinePointerText(p: BoardPointer, colLabels?: string[]): string {
  return `${p.label}=${colLabels?.[p.index] ?? p.index}`;
}

/** Ước lượng bề ngang chip con trỏ (mono 12px). */
function chipWidth(label: string): number {
  return Math.ceil(label.length * 7.3) + 10;
}

/**
 * Xếp con trỏ vào các tầng để chip không chồng nhau: tầng 0 sát hàng,
 * con trỏ trùng/kề nhau mà chip rộng hơn ô thì xuống tầng dưới.
 */
function layoutPointers(pointers: BoardPointer[], colX: ColX): Map<string, number> {
  const sorted = [...pointers].sort((a, b) => a.index - b.index || a.label.localeCompare(b.label));
  const levelEnds: number[] = [];
  const out = new Map<string, number>();
  for (const p of sorted) {
    const cx = colX(p.index);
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
    // Độ dài nhãn hàng và giá trị ô dài nhất (để đặt bề rộng nhãn và cỡ chữ ô).
    let labelChars = 0;
    let labelWords = 0;
    let labelWordChars = 0;
    let valueChars = 1;
    // Giá trị dài nhất của từng cột; số ký tự con trỏ khi gộp vào nhãn hàng.
    const colChars: number[] = [];
    // Nhãn cột dài nhất của từng cột (để cột đủ rộng cho nhãn).
    const colLabelChars: number[] = [];
    const ptrRows = new Set<number>();
    let ptrChars = 0;
    for (const b of boards) {
      b?.colLabels?.forEach((l, ci) => {
        colLabelChars[ci] = Math.max(colLabelChars[ci] ?? 0, [...l].length);
      });
      b?.rows.forEach((r, ri) => {
        labelChars = Math.max(labelChars, [...(r.label ?? '')].length);
        const words = (r.label ?? '').split(/\s+/).filter(Boolean);
        labelWords = Math.max(labelWords, words.length);
        for (const w of words) labelWordChars = Math.max(labelWordChars, [...w].length);
        if (r.display !== 'bars') {
          r.cells.forEach((c, ci) => {
            const len = [...c.value].length;
            valueChars = Math.max(valueChars, len);
            colChars[ci] = Math.max(colChars[ci] ?? 0, len);
          });
        }
        if (r.pointers && r.pointers.length > 0) {
          ptrRows.add(ri);
          const t = r.pointers.map((p) => inlinePointerText(p, b.colLabels)).join(' ');
          ptrChars = Math.max(ptrChars, [...t].length + 1);
        }
      });
    }
    return {
      cols,
      rows,
      hasLabel,
      hasColLabels,
      hasCaption,
      barsMax,
      isBars,
      labelChars,
      labelWords,
      labelWordChars,
      valueChars,
      colChars,
      colLabelChars,
      ptrRowCount: ptrRows.size,
      ptrChars,
    };
  }, [boards]);

  // Bảng có nhiều hàng mang con trỏ (DP, quay lui, sàng): gộp con trỏ vào nhãn hàng
  // thay vì dành một làn riêng cho mỗi hàng, để bảng vừa khung với ô đủ lớn.
  const inlinePtrs = !compact && shape.ptrRowCount >= BOARD.inlinePointerRows;
  const labelChars = shape.labelChars + (inlinePtrs ? shape.ptrChars : 0);
  // Nhãn hàng rộng theo nhãn dài nhất (mono 12px ≈ 7.3px/ký tự), trong khoảng 56–150px;
  // dài hơn thì nhãn xuống hai dòng (CSS), không cắt giữa chữ.
  const fullLabelW =
    shape.hasLabel || inlinePtrs
      ? Math.min(BOARD.labelWMax, Math.max(LABEL_W, Math.ceil(labelChars * LABEL_CH) + 16))
      : 0;
  // Nhãn cột vượt COL_LABEL_W_MAX thì xuống hai dòng: hàng nhãn cột cao hơn.
  const colHeadH = !shape.hasColLabels
    ? 0
    : shape.colLabelChars.some((c) => labelWidth(c) > COL_LABEL_W_MAX)
      ? COL_LABEL_H2
      : COL_LABEL_H;
  const n = Math.max(1, shape.cols);
  const cellMax = compact ? BOARD.cellMaxCompact : CELL_MAX;
  // Cột có nhãn cột dài được nới sẵn tới bề ngang nhãn (không phụ thuộc cỡ ô).
  const colMin = Array.from({ length: n }, (_, ci) =>
    Math.min(COL_LABEL_W_MAX, labelWidth(shape.colLabelChars[ci] ?? 0)),
  );
  // Cột nhãn hàng cách cột ô đầu một GAP: tính cả khoảng này, kẻo cột cuối lẹm mép.
  const availFor = (lw: number): number =>
    Math.max(0, size.width - 2 * PAD - (lw > 0 ? lw + GAP : 0));
  // Cỡ ô lớn nhất để mọi cột, kể cả cột đã nới theo nhãn cột, vừa bề ngang `av`.
  const fitW = (av: number): number => {
    let c = Math.floor((av + GAP) / n) - GAP;
    for (let k = 0; k < 3; k++) {
      let fixed = 0;
      let free = 0;
      for (const m of colMin) {
        if (m > c) fixed += m;
        else free++;
      }
      if (free === 0) break;
      const next = Math.floor((av - fixed - (n - 1) * GAP) / free);
      if (next >= c) break;
      c = next;
    }
    return c;
  };
  // Khung hẹp: nhãn hàng hai chữ (ví dụ "giá trị") chiếm chỗ của ô, đẩy bảng cuộn ngang
  // và ô đầu lẹm dưới nhãn dính. Nếu cho nhãn xuống hai dòng giúp cả bảng vừa bề ngang
  // với ô từ CELL_MIN_W trở lên thì dùng nhãn hẹp; không thì giữ nhãn một dòng như cũ.
  let labelW = fullLabelW;
  if (
    fullLabelW > 0 &&
    !inlinePtrs &&
    shape.labelWords <= 2 &&
    size.width > 0 &&
    fitW(availFor(fullLabelW)) < CELL_MIN
  ) {
    const tight = Math.min(fullLabelW, Math.ceil(shape.labelWordChars * LABEL_CH) + 16);
    if (fitW(availFor(tight)) >= CELL_MIN_W) labelW = tight;
  }
  const cellW = fitW(availFor(labelW));

  // Số tầng con trỏ lớn nhất của mỗi hàng qua mọi bước (giữ chiều cao làn ổn định).
  // Tính với cỡ ô theo bề ngang; chênh lệch nhỏ khi ô co theo chiều cao là chấp nhận được.
  const laneLevels = useMemo(() => {
    const levels: number[] = [];
    if (inlinePtrs) return levels;
    const c = Math.max(CELL_MIN, Math.min(cellMax, cellW));
    const colX: ColX = (i) => i * (c + GAP) + c / 2;
    for (const b of boards) {
      b?.rows.forEach((r, ri) => {
        if (!r.pointers || r.pointers.length === 0) return;
        const lv = layoutPointers(r.pointers, colX);
        const max = Math.max(...lv.values()) + 1;
        levels[ri] = Math.max(levels[ri] ?? 0, max);
      });
    }
    return levels;
  }, [boards, cellW, cellMax, inlinePtrs]);

  // Co ô theo cả chiều cao: toàn bảng vừa khung nếu có thể (tối thiểu CELL_MIN).
  // Khoảng GAP nằm giữa các khối (nhãn cột, các hàng): số khối − 1, nên bớt một GAP.
  // Khung thấp: nếu thiếu chưa tới một hàng thì giảm lề dọc còn PAD_LOW và cho ô xuống
  // CELL_MIN_LOW để bảng vừa khít, không sinh thanh cuộn trong cảnh.
  const fitCell = (padY: number): number => {
    let fixed = 2 * padY + (shape.hasColLabels ? colHeadH + GAP : 0) - GAP;
    let cellRows = 0;
    for (let ri = 0; ri < shape.rows; ri++) {
      const lanes = laneLevels[ri] ?? 0;
      fixed += lanes > 0 ? LANE_H + (lanes - 1) * LANE_STEP : 0;
      fixed += GAP;
      if (shape.isBars[ri]) fixed += 18 + 64;
      else cellRows++;
    }
    return cellRows > 0 ? Math.floor((size.height - fixed) / cellRows) : Infinity;
  };
  let cellH = Infinity;
  let padY: number = PAD;
  let cellFloor: number = CELL_MIN;
  if (!compact && size.height > 0) {
    cellH = fitCell(PAD);
    if (cellH < CELL_MIN) {
      const low = fitCell(PAD_LOW);
      if (low >= CELL_MIN_LOW) {
        padY = PAD_LOW;
        cellH = low;
        cellFloor = CELL_MIN_LOW;
      }
    }
  }
  // Thiếu bề ngang chỉ vài px mỗi ô: co ô xuống tới CELL_MIN_W để cột cuối không bị
  // cắt mép (cuộn ngang chỉ khi thật sự không vừa).
  if (cellW < cellFloor && cellW >= CELL_MIN_W) cellFloor = cellW;
  const cell = Math.max(cellFloor, Math.min(cellMax, cellW, cellH));

  // Chữ trong ô co theo giá trị dài nhất (tối thiểu 9px); cột nào vẫn không đủ chỗ
  // thì rộng ra theo giá trị dài nhất của cột (cảnh cuộn ngang) thay vì cắt chữ.
  const cellFs = Math.max(9, Math.min(14, Math.floor((cell - 6) / (shape.valueChars * MONO_RATIO))));
  const colW = useMemo(
    () =>
      Array.from({ length: n }, (_, ci) =>
        Math.max(
          cell,
          Math.ceil((shape.colChars[ci] ?? 0) * cellFs * MONO_RATIO) + 6,
          Math.min(COL_LABEL_W_MAX, labelWidth(shape.colLabelChars[ci] ?? 0)),
        ),
      ),
    [n, cell, cellFs, shape.colChars, shape.colLabelChars],
  );
  const wide = colW.some((w) => w > cell);
  const colX = useMemo<ColX>(() => {
    const left: number[] = [];
    let x = 0;
    for (const w of colW) {
      left.push(x);
      x += w + GAP;
    }
    return (i) => (left[i] ?? i * (cell + GAP)) + (colW[i] ?? cell) / 2;
  }, [colW, cell]);

  // Nhãn con trỏ ở cột cuối có thể nhô quá mép phải hàng: chừa sẵn phần nhô lớn nhất
  // (qua mọi bước) để hàng không tràn ngang.
  const ptrOver = useMemo(() => {
    if (inlinePtrs) return 0;
    const right = colX(n - 1) + (colW[n - 1] ?? cell) / 2;
    let over = 0;
    for (const b of boards) {
      for (const r of b?.rows ?? []) {
        for (const p of r.pointers ?? []) {
          const half = labelWidth(p.label.length) / 2 + 3;
          over = Math.max(over, Math.ceil(colX(p.index) + half - right));
        }
      }
    }
    return over;
  }, [boards, colX, colW, n, cell, inlinePtrs]);

  // Chiều cao vùng cột (bars) lấp phần còn lại của khung.
  const barsCount = shape.isBars.filter(Boolean).length;
  let fixedH = 2 * padY + (shape.hasColLabels ? colHeadH + GAP : 0) - GAP;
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

  // Giữ các ô đang xử lý trong tầm nhìn: đặt scrollTop/scrollLeft của chính khung cảnh
  // (không cuộn trang). Nhiều ô thì giữ cả cụm nếu vừa, không thì ưu tiên ô ở hàng dưới
  // cùng (thường là ô đang tính của bảng DP).
  useLayoutEffect(() => {
    const box = scrollRef.current;
    if (!box) return;
    let els = [
      ...box.querySelectorAll<HTMLElement>('.viz-bcell--active, .viz-bcell--swap, .viz-bcell--compare'),
    ];
    if (els.length === 0) els = [...box.querySelectorAll<HTMLElement>('.viz-ptr')].slice(0, 1);
    if (els.length === 0) return;
    const b = box.getBoundingClientRect();
    const stickyL = labelW + PAD;
    const stickyT = shape.hasColLabels ? colHeadH + padY : padY;
    const rs = els.map((e) => e.getBoundingClientRect());
    // Toạ độ trong nội dung cuộn.
    const toY = (y: number) => y - b.top + box.scrollTop;
    const toX = (x: number) => x - b.left + box.scrollLeft;
    let top = Math.min(...rs.map((r) => toY(r.top)));
    let bottom = Math.max(...rs.map((r) => toY(r.bottom)));
    let left = Math.min(...rs.map((r) => toX(r.left)));
    let right = Math.max(...rs.map((r) => toX(r.right)));
    const viewH = box.clientHeight - stickyT;
    const viewW = box.clientWidth - stickyL;
    if (bottom - top > viewH - 8) {
      const last = rs.reduce((a, r) => (r.bottom > a.bottom ? r : a));
      top = toY(last.top);
      bottom = toY(last.bottom);
    }
    if (right - left > viewW - 8) {
      const first = rs[0];
      left = toX(first.left);
      right = toX(first.right);
    }
    // Mép dưới và mép phải mờ đi khi còn nội dung khuất: chừa FADE để ô đang xử lý
    // không nằm trong vùng mờ.
    const FADE = 24;
    let st = box.scrollTop;
    if (top < st + stickyT) st = top - stickyT - 4;
    else if (bottom > st + box.clientHeight - FADE) st = bottom - box.clientHeight + FADE;
    let sl = box.scrollLeft;
    if (left < sl + stickyL) sl = left - stickyL - 4;
    else if (right > sl + box.clientWidth - FADE) sl = right - box.clientWidth + FADE;
    box.scrollTop = Math.max(0, st);
    box.scrollLeft = Math.max(0, sl);
  }, [index, labelW, shape.hasColLabels, colHeadH, reducedMotion, cell, padY]);

  const style = {
    '--cell-size': `${cell}px`,
    '--cell-gap': `${GAP}px`,
    '--board-pad-y': `${padY}px`,
    '--label-w': `${labelW}px`,
    '--cols': n,
    '--cell-fs': `${cellFs}px`,
    '--col-head-h': `${colHeadH || COL_LABEL_H}px`,
    ...(wide ? { '--col-tpl': colW.map((w) => `${w}px`).join(' ') } : {}),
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
              colX={colX}
              labelW={labelW}
              inlinePtrs={inlinePtrs}
              lanes={laneLevels[ri] ?? 0}
              bars={shape.isBars[ri] === true}
              barMax={shape.barsMax[ri] ?? 0}
              barArea={barArea}
              colLabels={board?.colLabels}
              ptrOver={ptrOver}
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
  colX: ColX;
  labelW: number;
  inlinePtrs: boolean;
  lanes: number;
  bars: boolean;
  barMax: number;
  barArea: number;
  colLabels?: string[];
  /** Phần nhãn con trỏ nhô quá mép phải hàng (px). */
  ptrOver: number;
}

function RowView(props: RowViewProps) {
  const { row, cols, colX, labelW, inlinePtrs, lanes, bars, barMax, barArea, colLabels, ptrOver } = props;
  const name = row?.label ?? '';
  const levels = useMemo(
    () => (row?.pointers && !inlinePtrs ? layoutPointers(row.pointers, colX) : new Map<string, number>()),
    [row?.pointers, colX, inlinePtrs],
  );
  const laneH = lanes > 0 ? LANE_H + (lanes - 1) * LANE_STEP : 0;

  return (
    <div className="viz-board__rowwrap" style={ptrOver > 0 ? { paddingRight: ptrOver } : undefined}>
      <div className={`viz-board__row${bars ? ' viz-board__row--bars' : ''}`} role="list" aria-label={name ? `Hàng ${name}` : 'Hàng'}>
        {labelW > 0 && (
          <span className="viz-board__rowlabel" title={name}>
            {name}
            {inlinePtrs &&
              (row?.pointers ?? []).map((p) => (
                <span
                  key={p.label}
                  className={`viz-ptr-inline viz-ptr--${pointerTone(p.label)}`}
                  aria-label={`Con trỏ ${p.label} ở chỉ số ${p.index}`}
                >
                  {inlinePointerText(p, colLabels)}
                </span>
              ))}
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
        <div className="viz-board__lane" style={{ height: laneH, marginLeft: labelW > 0 ? labelW + GAP : 0, marginRight: -ptrOver }} aria-label="Con trỏ">
          {(row?.pointers ?? []).map((p) => {
            const lv = levels.get(p.label) ?? 0;
            const x = colX(p.index);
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
