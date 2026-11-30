/**
 * Hợp đồng dữ liệu của hệ thống mô phỏng code từng bước.
 *
 * Mỗi thuật toán là một file `src/visualizer/algorithms/<topicId>.ts`
 * export default một `AlgorithmVisualization`. Engine chỉ đọc danh sách
 * `TraceStep` đã tính sẵn nên việc tua tới/lui luôn nhất quán.
 */

export interface VizNode {
  id: string;
  /** Nhãn hiển thị trong đỉnh; mặc định dùng `id`. */
  label?: string;
  /** Toạ độ trong hệ viewBox 0..100 (x) và 0..70 (y). */
  x: number;
  y: number;
}

export interface VizEdge {
  id: string;
  from: string;
  to: string;
  weight?: number;
}

export interface VizGraph {
  directed: boolean;
  nodes: VizNode[];
  edges: VizEdge[];
}

export type NodeState =
  | 'default'
  | 'active' // đỉnh đang được xử lý
  | 'frontier' // đã vào queue/stack, chờ xử lý
  | 'visited' // đã thăm
  | 'done' // đã xử lý xong hoàn toàn
  | 'highlight' // nhấn mạnh đặc biệt (khớp, gốc SCC, kết quả)
  | 'muted';

export type EdgeState =
  | 'default'
  | 'active' // cạnh đang xét
  | 'tree' // cạnh được chọn (cây BFS/DFS, cây khung, đường đi)
  | 'rejected' // cạnh bị loại
  | 'highlight' // nhấn mạnh đặc biệt (cầu, cạnh ngược)
  | 'muted';

export interface StructureItem {
  label: string;
  /** Giá trị phụ, ví dụ khoảng cách trong priority_queue. */
  value?: string;
  state?: 'default' | 'active' | 'new' | 'removed';
}

/** Một cấu trúc dữ liệu phụ hiển thị cạnh đồ thị. */
export interface StructureView {
  kind: 'queue' | 'stack' | 'heap' | 'list' | 'array';
  title: string;
  /**
   * queue: phần tử đầu hàng đợi đứng trước. stack: đỉnh stack đứng cuối.
   * array: mỗi item là một ô, `label` là chỉ số, `value` là giá trị.
   */
  items: StructureItem[];
}

/**
 * Câu hỏi "đoán bước kế": hỏi NGAY TRƯỚC khi bước mang nó được hiện ra, lúc
 * người học còn đang nhìn bước liền trước. Đáp án phải suy ra được từ trạng
 * thái của bước liền trước và code.
 */
export interface StepPrediction {
  /** Câu hỏi, có định dạng nội dòng (`code`, $...$). */
  prompt: string;
  /** 2–4 lựa chọn ngắn, không trùng nhau. */
  choices: string[];
  /** Chỉ số (từ 0) của lựa chọn đúng. */
  answer: number;
  /** Giải thích sau khi trả lời; bỏ trống thì dùng `description` của bước. */
  explain?: string;
}

export interface TraceStep {
  /** Điểm dừng hỏi trước khi hiện bước này; không đặt ở bước đầu tiên. */
  predict?: StepPrediction;
  /** Dòng code đang chạy (đánh số từ 1 theo `code`). */
  line: number | number[];
  /** Giải thích bằng tiếng Việt điều vừa xảy ra ở bước này. */
  description: string;
  /** Trạng thái các đỉnh; đỉnh không nêu mặc định là 'default'. */
  nodes: Record<string, NodeState>;
  /** Trạng thái các cạnh theo `VizEdge.id`. */
  edges: Record<string, EdgeState>;
  /** Nhãn nhỏ cạnh đỉnh, ví dụ "d=3" hoặc "num 2 / low 1". */
  badges?: Record<string, string>;
  structures: StructureView[];
  /** Biến vô hướng đang theo dõi, ví dụ { u: "3", v: "5" }. */
  variables?: Record<string, string>;
  /**
   * Cảnh chính dạng bảng/mảng (bắt buộc ở mọi bước khi `stage === 'board'`).
   * Dùng cho mảng, xâu, bảng quy hoạch động, sắp xếp, hai con trỏ...
   */
  board?: BoardView;
}

export type CellState =
  | 'default'
  | 'active' // ô đang xử lý
  | 'compare' // ô đang được so sánh
  | 'swap' // ô vừa đổi chỗ / vừa ghi giá trị mới
  | 'window' // ô nằm trong đoạn/cửa sổ đang xét
  | 'selected' // ô được chọn vào kết quả
  | 'sorted' // ô đã ở đúng vị trí cuối / đã chốt
  | 'highlight' // nhấn mạnh đặc biệt
  | 'muted'; // ô đã loại khỏi phạm vi tìm kiếm

export interface BoardCell {
  value: string;
  state?: CellState;
}

export interface BoardPointer {
  /** Chỉ số cột (tính từ 0) mà con trỏ đang trỏ tới. */
  index: number;
  /** Tên biến: "l", "r", "mid", "i", "j"... */
  label: string;
}

export interface BoardRow {
  /** Tên mảng hiển thị đầu hàng: "a", "pref", "dp[2]"... */
  label?: string;
  cells: BoardCell[];
  /** Con trỏ vẽ ngay dưới hàng này. */
  pointers?: BoardPointer[];
  /** 'bars': vẽ cột cao theo giá trị số (sắp xếp); mặc định 'cells'. */
  display?: 'cells' | 'bars';
}

export interface BoardView {
  rows: BoardRow[];
  /** Nhãn cột dùng chung (chỉ số 0..n-1, ký tự của xâu, sức chứa balo...). */
  colLabels?: string[];
  caption?: string;
}

/** Đồ thị rỗng cho các mô phỏng dạng bảng. */
export const EMPTY_GRAPH: VizGraph = { directed: false, nodes: [], edges: [] };

export interface LegendItem {
  kind: 'node' | 'edge';
  state: NodeState | EdgeState;
  label: string;
}

export interface AlgorithmVisualization {
  /** Trùng với topic id trên roadmap. */
  id: string;
  title: string;
  /** Mã C++ hiển thị ở khung bên trái. */
  code: string;
  /**
   * 'graph' (mặc định): cảnh chính là đồ thị/cây. 'board': cảnh chính là
   * `TraceStep.board`, khi đó `graph` dùng `EMPTY_GRAPH`.
   */
  stage?: 'graph' | 'board';
  graph: VizGraph;
  legend?: LegendItem[];
  /**
   * Cho học sinh nhập dữ liệu riêng (chỉ mô phỏng dạng mảng/bảng). Bỏ trống thì
   * player không hiện nút "Dữ liệu của em".
   */
  input?: VizInputSpec;
  /**
   * Mã C++ khi chạy với dữ liệu của em, cho bài mà dữ liệu nằm ngay trong code
   * (ví dụ khởi tạo mảng). Phải giữ nguyên số dòng so với `code`.
   */
  codeFor?: (input: VizInputValues) => string;
  /**
   * Sinh toàn bộ các bước; phải thuần (không phụ thuộc trạng thái ngoài).
   * Không truyền `input` thì dùng dữ liệu mẫu và trace giữ nguyên như cũ; có
   * `input` thì đó là giá trị đã qua `validateInput` (đúng mọi ràng buộc của `input`).
   */
  buildTrace: (input?: VizInputValues) => TraceStep[];
}

/** Giá trị của một ô nhập: một số nguyên hoặc một dãy số nguyên. */
export type VizInputValue = number | number[];
/** Dữ liệu học sinh nhập, theo `VizInputField.id`. */
export type VizInputValues = Record<string, VizInputValue>;

/** Một ô nhập dữ liệu của mô phỏng. */
export interface VizInputField {
  id: string;
  /** Nhãn hiển thị cạnh ô, ví dụ "Mảng a (đã sắp tăng dần)". */
  label: string;
  kind: 'int' | 'int-list';
  /** Dữ liệu mẫu đang dùng khi không nhập gì (khớp hằng số trong file mô phỏng). */
  default: VizInputValue;
  /** Khoảng giá trị cho phép của mỗi số (gồm cả hai đầu). */
  min: number;
  max: number;
  /** Lý do của khoảng giá trị, nối sau lời báo lỗi, ví dụ "vì code chỉ đúng khi mọi a[i] > 0". */
  rangeWhy?: string;
  /** Độ dài cho phép của dãy (chỉ với `int-list`); giữ cảnh không vỡ. */
  minLength?: number;
  maxLength?: number;
  /** Dãy phải sắp không giảm; `why` giải thích vì sao, nối vào lời báo lỗi. */
  sorted?: { why: string };
  /** Gợi ý ngắn dưới ô, ví dụ "3 đến 12 số, cách nhau bằng dấu cách hoặc dấu phẩy". */
  hint?: string;
}

/** Lỗi gắn với một ô nhập. */
export interface VizInputIssue {
  field: string;
  message: string;
}

export interface VizInputSpec {
  fields: VizInputField[];
  /**
   * Ràng buộc giữa nhiều ô, ví dụ "l ≤ r ≤ n". Chỉ nhận các ô đã đọc được (ô
   * lỗi vắng mặt), nên phải tự bỏ qua khi thiếu ô cần dùng. Trả về mọi lỗi tìm
   * thấy, mỗi lỗi gắn vào từng ô liên quan; mảng rỗng khi hợp lệ.
   */
  check?: (values: Partial<VizInputValues>) => VizInputIssue[];
}
