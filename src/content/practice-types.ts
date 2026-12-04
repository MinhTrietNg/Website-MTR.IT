/**
 * Lược đồ dữ liệu luyện tập: câu hỏi cuối bài, gợi ý nhiều tầng, dữ liệu bổ
 * sung cho chủ đề và kho đề thi. Kiểm bằng `scripts/validate-practice.mjs`.
 *
 * Nơi đặt dữ liệu:
 * - `src/content/<chuyên đề>/quizzes.json`      → {@link QuizzesFile}
 * - `src/content/<chuyên đề>/hints.json`        → {@link HintsFile}
 * - `src/content/<chuyên đề>/topic-extras.json` → {@link TopicExtrasFile}
 * - `src/content/exams/<id>.json`               → {@link ExamProblem} (tên file = id)
 *
 * Chuỗi văn bản (đề câu hỏi, lựa chọn, giải thích, gợi ý…) dùng định dạng nội
 * dòng như nội dung hiện có (xem `inline-tokens.ts`): `code`, $...$, \$, **đậm**.
 */
import type { Block } from './types';

// ---------------------------------------------------------------------------
// 1. Câu hỏi cuối bài
// ---------------------------------------------------------------------------

/** Một câu trắc nghiệm một đáp án đúng. */
export interface QuizQuestion {
  /** Đề câu hỏi, có định dạng nội dòng. */
  prompt: string;
  /** 2–5 lựa chọn, không trùng nhau. */
  choices: string[];
  /** Chỉ số (từ 0) của lựa chọn đúng trong `choices`. */
  answer: number;
  /** Giải thích vì sao đáp án đúng (và vì sao các lựa chọn khác sai). */
  explain: string;
}

/** Bộ câu hỏi cuối bài của một chủ đề. */
export interface TopicQuiz {
  /** Id chủ đề trong roadmap.json của cùng chuyên đề. */
  topic: string;
  /** 3–5 câu. */
  questions: QuizQuestion[];
}

export interface QuizzesFile {
  quizzes: TopicQuiz[];
}

// ---------------------------------------------------------------------------
// 2. Gợi ý nhiều tầng cho bài tập
// ---------------------------------------------------------------------------

/**
 * Loại tầng gợi ý, xếp từ ít lộ lời giải tới nhiều:
 * hướng đi → ý chính → từng bước.
 */
export type HintTierKind = 'direction' | 'key-idea' | 'steps';

export interface HintTier {
  kind: HintTierKind;
  /** Nội dung gợi ý, có định dạng nội dòng. */
  text: string;
}

/** Gợi ý nhiều tầng cho một bài trong problems.json. */
export interface ProblemHints {
  /** `Problem.id` trong problems.json của cùng chuyên đề. */
  problem: string;
  /**
   * 2–3 tầng, `kind` tăng ngặt theo thứ tự direction → key-idea → steps; tầng
   * đầu luôn là `direction`.
   */
  tiers: HintTier[];
  /** Bài nên làm (đánh dấu nổi bật trong danh sách). */
  recommended: boolean;
}

export interface HintsFile {
  hints: ProblemHints[];
}

// ---------------------------------------------------------------------------
// 3. Dữ liệu bổ sung cho chủ đề
// ---------------------------------------------------------------------------

/** Kỳ thi: HSG lớp 9, HSG lớp 12 (cấp tỉnh/quốc gia), VOI. */
export type ExamKind = 'hsg9' | 'hsg12' | 'voi';

export type ExamPriority = 'high' | 'medium' | 'low';

export interface TopicExamRelevance {
  exam: ExamKind;
  priority: ExamPriority;
}

export interface TopicExtra {
  /** Id chủ đề trong roadmap.json của cùng chuyên đề. */
  topic: string;
  /**
   * Số giờ học ước lượng (> 0). Nguồn chính là `TopicMeta.estimatedHours` trong
   * `types.ts`; chỉ ghi ở đây khi cần ghi đè giá trị đó.
   */
  estimatedHours?: number;
  /** Kỳ thi liên quan, mỗi kỳ thi xuất hiện tối đa một lần. */
  exams: TopicExamRelevance[];
}

export interface TopicExtrasFile {
  topics: TopicExtra[];
}

/** Một chủ đề cần cho một kỳ thi, gom trên mọi chuyên đề (`topicsForExam`). */
export interface ExamTopicEntry {
  subjectId: string;
  topicId: string;
  priority: ExamPriority;
  /** `TopicExtra.estimatedHours` nếu có, ngược lại `TopicMeta.estimatedHours`. */
  estimatedHours: number;
}

// ---------------------------------------------------------------------------
// 4. Kho đề thi
// ---------------------------------------------------------------------------

/**
 * Giấy phép của đề gốc:
 * - `cc-by`, `cc-by-sa`: được dùng lại theo giấy phép, ghi nguồn.
 * - `viet-lai`: không dùng lại nguyên văn, đề trong kho là bản viết lại.
 * - `chi-dan-link`: chỉ dẫn link, không chứa đề (bỏ trống `statement`).
 */
export type ExamLicense = 'cc-by' | 'cc-by-sa' | 'viet-lai' | 'chi-dan-link';

/** Mức kiểm chứng lời giải, từ mạnh tới yếu. */
export type ExamVerification =
  | 'test-chinh-thuc'
  | 'oj-chap-nhan'
  | 'doi-chieu-trau'
  | 'chua-kiem';

export interface ExamContest {
  kind: ExamKind;
  /** Địa phương (tỉnh/thành) với kỳ thi cấp tỉnh; bỏ trống với VOI. */
  region?: string;
  year: number;
}

export interface ExamSource {
  /** URL đề gốc, https://. */
  url: string;
  license: ExamLicense;
}

export interface ExamLimits {
  /** Giới hạn thời gian mỗi test, mili giây. */
  timeMs: number;
  /** Giới hạn bộ nhớ, MB. */
  memoryMb: number;
}

export interface SubmitLink {
  /** Tên online judge, ví dụ "VNOJ", "Codeforces". */
  oj: string;
  url: string;
}

/** Bậc thang dẫn học sinh từ gợi ý tới ý chính của một subtask. */
export interface SubtaskLadder {
  /** Gợi ý theo thứ tự, ít nhất một. */
  hints: string[];
  /** Câu hỏi để học sinh dự đoán trước khi xem ý chính. */
  predict?: QuizQuestion;
  keyIdea: string;
  /** Bẫy thường gặp (tràn số, biên, đọc sai đề…). */
  pitfalls: string[];
}

export interface SubtaskSolution {
  /** Mã nguồn C++ đầy đủ, biên dịch được. */
  code: string;
  /** Id subtask đứng trước để hiển thị phần khác biệt. */
  diffFrom?: string;
  /** Độ phức tạp thực tế của lời giải, ví dụ "O(n log n)". */
  complexity: string;
}

export interface ExamSubtask {
  /** Id duy nhất trong đề, ví dụ "st1". */
  id: string;
  points: number;
  /** Ràng buộc của subtask, có định dạng nội dòng. */
  constraints: string;
  /** Độ phức tạp cần đạt để ăn subtask. */
  targetComplexity: string;
  ladder: SubtaskLadder;
  solution: SubtaskSolution;
  /**
   * Id mô phỏng trong `src/visualizer/algorithms/<id>.ts`. Id trùng một chủ đề
   * thì trang bài thi dẫn link sang chủ đề đó; id riêng của kho đề (`exam-*`)
   * thì mô phỏng chạy ngay trong bậc thang, dưới ý chính của subtask.
   */
  visualization?: string;
  /** Nhãn mẫu ăn điểm, ví dụ "trâu", "tiền tố", "hai con trỏ". */
  patterns: string[];
}

export interface StrategyStep {
  subtask: string;
  minutes: number;
}

/** Chiến thuật phòng thi: làm subtask nào trước, bao lâu, kỳ vọng bao điểm. */
export interface ExamStrategy {
  /** Thứ tự làm; được bỏ qua subtask, không lặp lại. */
  steps: StrategyStep[];
  /** Không vượt tổng điểm các subtask có trong `steps`. */
  expectedPoints: number;
  note?: string;
}

/** Một bài trong kho đề, lưu ở `src/content/exams/<id>.json`. */
export interface ExamProblem {
  id: string;
  title: string;
  contest: ExamContest;
  source: ExamSource;
  /** Đề đã viết lại; bắt buộc trừ khi `source.license` là `chi-dan-link`. */
  statement?: Block[];
  limits: ExamLimits;
  submit: SubmitLink[];
  verification: ExamVerification;
  /** Id chủ đề có thật trong roadmap của bất kỳ chuyên đề nào. */
  prerequisites: string[];
  /** Tổng điểm khai báo; mặc định 100. */
  totalPoints?: number;
  subtasks: ExamSubtask[];
  strategy: ExamStrategy;
}

// ---------------------------------------------------------------------------
// 5. Sổ tay ăn điểm
// ---------------------------------------------------------------------------

/** Liên kết từ một mẫu ăn điểm sang chủ đề lý thuyết. */
export interface PlaybookTopicLink {
  /** Id chuyên đề (tên thư mục trong `src/content`). */
  subject: string;
  /** Id chủ đề có thật trong roadmap.json của chuyên đề đó. */
  topic: string;
}

/** Ví dụ minh họa của một mẫu: một subtask cụ thể và lời giải ngắn. */
export interface PlaybookExample {
  /** Đề rút gọn kèm ràng buộc của subtask, có định dạng nội dòng. */
  statement: string;
  /** Cách nhận ra mẫu trong ví dụ này và hướng giải, có định dạng nội dòng. */
  walkthrough: string;
  /** Mã nguồn C++ đầy đủ, biên dịch được. */
  code: string;
  /** Độ phức tạp của lời giải, ví dụ "O(2^n · n)". */
  complexity: string;
}

/**
 * Một mẫu trong Sổ tay ăn điểm, lưu ở `src/content/playbook/<id>.json`
 * (tên file = id). Mỗi mẫu trả lời: nhìn thấy gì trong ràng buộc thì nghĩ tới
 * cách nào để lấy điểm subtask.
 */
export interface PlaybookPattern {
  id: string;
  title: string;
  /** Một câu tóm tắt, hiện ở danh sách. */
  summary: string;
  /** Dấu hiệu nhận biết trong đề hoặc ràng buộc, 2–4 ý. */
  signals: string[];
  /** Ý tưởng chính, 2–5 đoạn ngắn có định dạng nội dòng. */
  idea: string[];
  examples: PlaybookExample[];
  /** Bẫy thường gặp, 2–4 ý. */
  pitfalls: string[];
  /** Chủ đề lý thuyết liên quan, ít nhất một. */
  topics: PlaybookTopicLink[];
}
