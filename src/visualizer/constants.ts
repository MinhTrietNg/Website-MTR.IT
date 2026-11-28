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
} as const;

/** Thời lượng một bước khi tự chạy ở tốc độ 1× (ms). */
export const STEP_MS = 1100;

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
