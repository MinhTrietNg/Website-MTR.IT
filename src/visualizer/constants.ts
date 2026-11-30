/** Hằng số giới hạn dùng chung của trình mô phỏng. */

/** Giới hạn nội dung của một bài mô phỏng (mức khuyến nghị và mức tối đa). */
export const VIZ_LIMITS = {
  /** Số ký tự mô tả bước nên giữ dưới mức này. */
  stepDescRecommended: 160,
  /** Vượt mức này thì cảnh báo ở chế độ phát triển. */
  stepDescMax: 260,
  boardColsMax: 23,
  boardRowsMax: 8,
  structItemsMax: 24,
  /** Trần số bước khi chạy với dữ liệu học sinh nhập (giới hạn ô nhập giữ dưới mức này). */
  inputStepsMax: 160,
} as const;

/** Thời lượng một bước khi tự chạy ở tốc độ 1× (ms). */
export const STEP_MS = 1100;

/** Số đo (px) bố cục player tính bằng JS. */
export const PLAYER = {
  /** Thẻ mô tả bước: cao theo phân vị descQuantile của các câu, trong khoảng này
   *  (descMaxNarrow cho điện thoại, chữ nhỏ). Câu dài hơn cuộn trong thẻ. */
  descMin: 64,
  descMax: 150,
  descMaxNarrow: 128,
  descQuantile: 0.85,
  /** Dải biến/cấu trúc dưới cảnh: cao theo nội dung, từ stripMin tới trần là
   *  --viz-strip-h của CSS; stripMax chỉ dùng khi không đọc được biến đó. */
  stripMin: 52,
  stripMax: 112,
} as const;

/** Số đo của cảnh đồ thị SVG, theo đơn vị hệ viewBox. */
export const GRAPH = {
  /** Bán kính đỉnh. */
  nodeR: 4.4,
  /** Cỡ chữ trọng số cạnh. */
  weightFs: 2.9,
  /** Cỡ chữ và chiều cao nhãn phụ. */
  badgeFs: 2.5,
  badgeH: 3.8,
  /** Bề ngang một ký tự mono theo em. */
  charEm: 0.62,
  /** Lề quanh đồ thị để chừa chỗ cho nhãn phụ. */
  margin: 7,
  /** Độ cong của cặp cạnh ngược chiều. */
  curve: 5,
  /** Cỡ chữ đỉnh nhỏ nhất (≈ 11px ở khung 1366). */
  labelMin: 3.0,
} as const;

/** Dữ liệu tối thiểu để kiểm tra giới hạn (tránh phụ thuộc vòng với types.ts). */
interface LimitStep {
  description: string;
  board?: { rows: { cells: unknown[] }[] };
}

/**
 * Cảnh báo console (chỉ ở DEV) khi trace vượt giới hạn khuyến nghị.
 *
 * Parameters
 * ----------
 * id : mã bài mô phỏng, in kèm cảnh báo.
 * steps : các bước của trace.
 */
export function checkVizLimits(id: string, steps: readonly LimitStep[]): void {
  if (!import.meta.env.DEV) return;
  const issues: string[] = [];
  let longest = 0;
  let maxRows = 0;
  let maxCols = 0;
  for (const s of steps) {
    longest = Math.max(longest, [...s.description].length);
    const rows = s.board?.rows ?? [];
    maxRows = Math.max(maxRows, rows.length);
    for (const r of rows) maxCols = Math.max(maxCols, r.cells.length);
  }
  // Mức khuyến nghị của mô tả chỉ là hướng dẫn soạn bài; cảnh báo khi vượt Max.
  if (longest > VIZ_LIMITS.stepDescMax) {
    issues.push(`mô tả bước dài ${longest} ký tự (Max ${VIZ_LIMITS.stepDescMax})`);
  }
  if (maxRows > VIZ_LIMITS.boardRowsMax) {
    issues.push(`bảng ${maxRows} hàng (khuyến nghị ≤ ${VIZ_LIMITS.boardRowsMax})`);
  }
  if (maxCols > VIZ_LIMITS.boardColsMax) {
    issues.push(`bảng ${maxCols} cột (khuyến nghị ≤ ${VIZ_LIMITS.boardColsMax})`);
  }
  if (issues.length > 0) console.warn(`[VIZ_LIMITS] ${id}: ${issues.join('; ')}`);
}

/** Số đo (px) của cảnh bảng — khớp với biến trong visualizer.css. */
export const BOARD = {
  gap: 4,
  /** Cỡ ô tối thiểu: nhỏ hơn thì chữ khó đọc, chuyển sang cuộn trong cảnh. */
  cellMin: 28,
  cellMax: 48,
  /** Trần cỡ ô của dải phụ dưới cảnh đồ thị. */
  cellMaxCompact: 40,
  labelW: 56,
  labelWMax: 150,
  colLabelH: 20,
  laneH: 22,
  laneStep: 18,
  pad: 12,
  /** Từ số hàng mang con trỏ này trở lên thì gộp con trỏ vào nhãn hàng. */
  inlinePointerRows: 3,
} as const;
