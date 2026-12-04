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
   * Cho học sinh nhập dữ liệu riêng. Bỏ trống thì player không hiện nút "Dữ liệu
   * của em". Cách khai báo từng kiểu ô: xem `VizInputField`.
   */
  input?: VizInputSpec;
  /**
   * Mã C++ khi chạy với dữ liệu của em, cho bài mà dữ liệu nằm ngay trong code
   * (ví dụ khởi tạo mảng). Phải giữ nguyên số dòng so với `code`.
   */
  codeFor?: (input: VizInputValues) => string;
  /**
   * Đồ thị của cảnh khi chạy với dữ liệu của em, cho mô phỏng dạng đồ thị mà
   * học sinh nhập đỉnh và cạnh. Bỏ trống thì cảnh luôn vẽ `graph`. Id đỉnh và
   * id cạnh phải khớp với các id mà `buildTrace(input)` dùng trong `TraceStep`.
   * Toạ độ đỉnh tính bằng `layoutGraph` trong `algorithms-shared/layout.ts`.
   */
  graphFor?: (input: VizInputValues) => VizGraph;
  /**
   * Sinh toàn bộ các bước; phải thuần (không phụ thuộc trạng thái ngoài).
   * Không truyền `input` thì dùng dữ liệu mẫu và trace giữ nguyên như cũ; có
   * `input` thì đó là giá trị đã qua `validateInput` (đúng mọi ràng buộc của `input`).
   */
  buildTrace: (input?: VizInputValues) => TraceStep[];
}

/**
 * Giá trị của một ô nhập, theo `kind` của ô: `int` → number, `int-list` →
 * number[], `text` → string, `text-list` → string gồm các xâu nối bằng một dấu
 * cách (tách lại bằng `inputWords` hoặc `toWords`), `int-tuples` → number[]
 * gồm mọi bộ nối liền nhau (tách lại bằng `inputTuples` hoặc `toTuples`).
 *
 * Hai kiểu sau cố ý không dùng mảng lồng hay mảng xâu: mọi giá trị dạng mảng
 * đều là number[], nên `Array.isArray(v.a)` trong `check` luôn cho number[].
 */
export type VizInputValue = number | number[] | string;
/** Dữ liệu học sinh nhập, theo `VizInputField.id`. */
export type VizInputValues = Record<string, VizInputValue>;

/** Phần chung của mọi kiểu ô nhập. */
interface VizInputFieldBase {
  id: string;
  /** Nhãn hiển thị cạnh ô, ví dụ "Mảng a (đã sắp tăng dần)". */
  label: string;
  /** Gợi ý ngắn dưới ô, ví dụ "3 đến 12 số, cách nhau bằng dấu cách hoặc dấu phẩy". */
  hint?: string;
}

/** Khoảng giá trị của một số, dùng chung cho các kiểu ô chứa số. */
interface VizIntRange {
  /** Khoảng giá trị cho phép của mỗi số (gồm cả hai đầu). */
  min: number;
  max: number;
  /** Lý do của khoảng giá trị, nối sau lời báo lỗi, ví dụ "vì code chỉ đúng khi mọi a[i] > 0". */
  rangeWhy?: string;
}

/** Ô một số nguyên. Đọc trong `buildTrace` bằng `inputInt`. */
export interface VizIntField extends VizInputFieldBase, VizIntRange {
  kind: 'int';
  /** Dữ liệu mẫu đang dùng khi không nhập gì (khớp hằng số trong file mô phỏng). */
  default: number;
}

/** Ô một dãy số nguyên. Đọc trong `buildTrace` bằng `inputList`. */
export interface VizIntListField extends VizInputFieldBase, VizIntRange {
  kind: 'int-list';
  default: number[];
  /**
   * Số phần tử cho phép; giữ cảnh không vỡ. Hai số bằng nhau: đúng chừng đó số.
   * Mặc định `minLength` là 1; khai `minLength: 0` thì để trống ô là hợp lệ (dãy
   * rỗng). Bỏ `maxLength` thì không có trần (lời báo ghi "ít nhất n").
   */
  minLength?: number;
  maxLength?: number;
  /** Lý do của giới hạn số phần tử, ví dụ "vì code khai báo đúng 4 biến"; mặc định "để mô phỏng vừa màn hình và không quá dài". */
  lengthWhy?: string;
  /** Dãy phải sắp không giảm; `why` giải thích vì sao, nối vào lời báo lỗi. */
  sorted?: { why: string };
}

/**
 * Ô một xâu ký tự. Đọc trong `buildTrace` bằng `inputText`.
 *
 * Ví dụ (xâu mẫu của bài so khớp):
 *
 *     { id: 'p', label: 'Mẫu p', kind: 'text', default: 'ABAB',
 *       minLength: 1, maxLength: 10, lengthWhy: 'để bảng vừa màn hình',
 *       alphabet: TEXT_ALPHABET.alnum }
 *
 * Khoảng trắng ở hai đầu bị bỏ; khoảng trắng ở giữa là một ký tự và chỉ hợp lệ
 * khi `alphabet.chars` có dấu cách. Cần nhiều xâu (danh sách từ, nhiều mẫu) thì
 * dùng kiểu `text-list`, đừng tự tách một ô `text`.
 */
export interface VizTextField extends VizInputFieldBase {
  kind: 'text';
  default: string;
  /** Số ký tự cho phép (gồm cả hai đầu). `minLength: 0` thì để trống ô là hợp lệ (xâu rỗng). */
  minLength: number;
  maxLength: number;
  /** Lý do của giới hạn độ dài, nối sau lời báo lỗi, ví dụ "để bảng không quá 8 hàng". */
  lengthWhy?: string;
  /** Bảng chữ cái cho phép; có sẵn vài bảng trong `TEXT_ALPHABET` của customInput. */
  alphabet: VizAlphabet;
  /** Đổi xâu sang chữ hoa/chữ thường trước khi kiểm (bài không phân biệt hoa thường). */
  fold?: 'upper' | 'lower';
}

/** Bảng chữ cái cho phép của ô `text` và `text-list`. */
export interface VizAlphabet {
  /** Mọi ký tự được phép, viết liền, ví dụ "ab" hoặc "()[]". */
  chars: string;
  /** Tên bảng chữ cái trong lời báo lỗi, ví dụ "chữ cái thường a–z". */
  name: string;
  /** Lý do, nối sau lời báo lỗi, ví dụ "vì mỗi ô bảng chỉ hiện một ký tự". */
  why?: string;
}

/**
 * Ô nhiều xâu ký tự: danh sách từ cho trie, nhiều mẫu cần tìm... Học sinh gõ các
 * xâu cách nhau bằng dấu cách, dấu phẩy hoặc chấm phẩy (nên bảng chữ cái không
 * được chứa các dấu đó). Giá trị sau khi kiểm là một xâu gồm các xâu nối bằng
 * một dấu cách: đọc trong `buildTrace` bằng `inputWords(input, id, mẫu)`, còn
 * trong `VizInputSpec.check` thì tách bằng `toWords(v.words)`.
 *
 * Ví dụ danh sách từ chèn vào trie:
 *
 *     { id: 'words', label: 'Các từ chèn vào trie', kind: 'text-list',
 *       default: ['cat', 'car', 'dog'], noun: 'từ',
 *       minLength: 1, maxLength: 6, lengthWhy: 'để cây vừa màn hình',
 *       itemMaxLength: 5, itemLengthWhy: 'vì cây chỉ vẽ tối đa 5 tầng',
 *       alphabet: TEXT_ALPHABET.lower }
 *
 * Ràng buộc giữa các xâu (không trùng nhau, tổng độ dài...) viết trong `check`.
 */
export interface VizTextListField extends VizInputFieldBase {
  kind: 'text-list';
  /** Dữ liệu mẫu, viết theo từng xâu cho dễ đọc. */
  default: string[];
  /** Tên gọi một xâu trong lời báo lỗi: "từ", "mẫu"... Mặc định "từ". */
  noun?: string;
  /**
   * Số xâu cho phép. Mặc định `minLength` là 1; `minLength: 0` thì để trống ô là
   * hợp lệ. Bỏ `maxLength` thì không có trần.
   */
  minLength?: number;
  maxLength?: number;
  /** Lý do của giới hạn số xâu; mặc định "để mô phỏng vừa màn hình và không quá dài". */
  lengthWhy?: string;
  /** Số ký tự cho phép của mỗi xâu; `itemMinLength` mặc định là 1. */
  itemMinLength?: number;
  itemMaxLength: number;
  /** Lý do của giới hạn độ dài mỗi xâu, nối sau lời báo lỗi. */
  itemLengthWhy?: string;
  /** Bảng chữ cái cho phép của mọi xâu (không chứa dấu cách, dấu phẩy, chấm phẩy). */
  alphabet: VizAlphabet;
  /** Đổi sang chữ hoa/chữ thường trước khi kiểm. */
  fold?: 'upper' | 'lower';
}

/**
 * Ô nhiều bộ số, mỗi bộ đúng `size` số: danh sách cạnh `u v` (size 2) hoặc
 * `u v w` (size 3), lưới 2D nhập theo hàng (size = số cột). Ô này hiện thành
 * vùng nhập nhiều dòng. Giá trị sau khi kiểm là một dãy phẳng (các bộ nối liền
 * nhau): đọc trong `buildTrace` bằng `inputTuples(input, id, size, mẫu)`, còn
 * trong `VizInputSpec.check` thì tách bằng `toTuples(v.edges, size)`.
 *
 * Học sinh gõ mỗi bộ một dòng (hoặc ngăn các bộ bằng dấu `;`); khi đó bộ nào
 * thừa thiếu số sẽ bị báo đúng tên. Gõ liền một mạch cũng được: số được chia
 * lần lượt thành từng bộ và báo lỗi khi bộ cuối chưa đủ. Lưu ý dấu `;` ở ô này
 * ngăn các BỘ, khác ô `int-list` (ở đó `;` chỉ ngăn các số): trong `hint` nên
 * ghi rõ "mỗi dòng một cạnh" để học sinh không gõ `1;2;3`.
 *
 * Ví dụ danh sách cạnh có trọng số của đồ thị 6 đỉnh:
 *
 *     { id: 'edges', label: 'Danh sách cạnh', kind: 'int-tuples', size: 3,
 *       noun: 'cạnh', default: [[1, 2, 7], [2, 3, 4]],
 *       min: 1, max: 6, rangeWhy: 'vì đồ thị có 6 đỉnh',
 *       parts: [{ name: 'u' }, { name: 'v' }, { name: 'w', min: 0, max: 99 }],
 *       minLength: 1, maxLength: 9 }
 *
 * Ràng buộc giữa các bộ (cạnh trùng, u ≠ v, đồ thị liên thông...) viết trong
 * `VizInputSpec.check`.
 */
export interface VizIntTuplesField extends VizInputFieldBase, VizIntRange {
  kind: 'int-tuples';
  /** Dữ liệu mẫu, viết theo từng bộ cho dễ đọc. */
  default: number[][];
  /** Số lượng số của mỗi bộ (k ≥ 1). */
  size: number;
  /** Tên gọi một bộ trong lời báo lỗi: "cạnh", "hàng"... Mặc định "bộ". */
  noun?: string;
  /**
   * Tên và khoảng giá trị riêng của từng vị trí trong bộ (theo thứ tự); vị trí
   * không nêu `min`/`max` thì dùng `min`/`max` chung của ô.
   */
  parts?: { name?: string; min?: number; max?: number; rangeWhy?: string }[];
  /**
   * Số bộ cho phép; giữ cảnh không vỡ. Hai số bằng nhau: đúng chừng đó bộ. Mặc
   * định `minLength` là 1; `minLength: 0` thì để trống ô là hợp lệ (ví dụ đồ thị
   * không có cạnh). Bỏ `maxLength` thì không có trần.
   */
  minLength?: number;
  maxLength?: number;
  /** Lý do của giới hạn số bộ; mặc định "để mô phỏng vừa màn hình và không quá dài". */
  lengthWhy?: string;
}

/**
 * Một ô nhập dữ liệu của mô phỏng. Chọn kiểu bằng `kind`:
 *
 * - `int`: một số nguyên;
 * - `int-list`: một dãy số nguyên;
 * - `text`: một xâu ký tự trong bảng chữ cái cho trước;
 * - `text-list`: nhiều xâu ký tự (danh sách từ, nhiều mẫu);
 * - `int-tuples`: nhiều bộ số cùng cỡ (danh sách cạnh, lưới 2D theo hàng).
 *
 * Mọi giới hạn nên kèm lý do (`rangeWhy`, `lengthWhy`, `itemLengthWhy`, `alphabet.why`) để lời
 * báo lỗi giải thích được vì sao. Thêm mô phỏng mới chỉ cần khai báo `input`
 * và đọc giá trị trong `buildTrace`; không phải sửa player hay bảng nhập.
 */
export type VizInputField =
  | VizIntField
  | VizIntListField
  | VizTextField
  | VizTextListField
  | VizIntTuplesField;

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
