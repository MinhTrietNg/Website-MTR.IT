/** Một môn/chuyên đề lớn trên MTR.IT (ví dụ: Lý thuyết đồ thị). */
export interface Subject {
  id: string;
  title: string;
  tagline: string;
  description: string;
  status: 'available' | 'coming-soon';
  /** Ký hiệu ngắn hiển thị trên thẻ, ví dụ "G", "DP". */
  glyph: string;
  /** Nhóm trên trang chủ: nền tảng, cốt lõi, nâng cao. */
  track?: 'foundation' | 'core' | 'advanced';
  /** Thứ tự học đề xuất giữa các chuyên đề. */
  order?: number;
}

export interface Stage {
  id: string;
  title: string;
  goal: string;
  order: number;
}

export interface Reference {
  label: string;
  url: string;
}

/** Thông tin tóm tắt của một chủ đề trên roadmap. */
export interface TopicMeta {
  id: string;
  title: string;
  stage: string;
  order: number;
  prerequisites: string[];
  difficulty: 1 | 2 | 3 | 4 | 5;
  hsgRelevance: 'core' | 'important' | 'advanced';
  /** Kỳ thi mục tiêu thấp nhất cần tới chủ đề này. */
  level?: 'thcs' | 'thpt' | 'voi';
  estimatedHours: number;
  summary: string;
  intuition: string;
  keyIdeas: string[];
  complexity: { time: string; space: string };
  pitfalls: string[];
  visualizationIdea: string;
  references: Reference[];
}

export interface Roadmap {
  stages: Stage[];
  topics: TopicMeta[];
}

/**
 * Khối nội dung lý thuyết. Chuỗi văn bản hỗ trợ định dạng nội dòng (xem
 * `inline-tokens.ts`): `code`, công thức $...$ (LaTeX), dấu đô-la thật \$ và
 * **in đậm**. Tiêu đề (`heading`, `callout.title`) là văn bản thuần.
 *
 * Block `math` là công thức đứng riêng: `tex` là LaTeX không có dấu $ bao ngoài,
 * `caption` là cụm ngắn bằng văn bản thuần (còn làm nhãn cho trình đọc màn hình),
 * không chấm cuối.
 */
export type Block =
  | { type: 'p'; text: string }
  | { type: 'math'; tex: string; caption?: string }
  | { type: 'list'; items: string[] }
  | { type: 'steps'; items: string[] }
  | {
      type: 'callout';
      tone: 'tip' | 'warn' | 'info';
      title?: string;
      text: string;
    }
  | { type: 'table'; headers: string[]; rows: string[][] };

export interface TheorySection {
  heading: string;
  blocks: Block[];
}

export interface CodeSample {
  /** Văn bản thuần, không có $...$ hay backtick. */
  title: string;
  /** Mã nguồn C++ đầy đủ, biên dịch được. */
  source: string;
  explain?: string;
}

/** Nội dung chi tiết của một trang chủ đề. */
export interface TopicContent {
  id: string;
  sections: TheorySection[];
  code: CodeSample[];
}

export interface Problem {
  id: string;
  title: string;
  source: string;
  url: string;
  topic: string;
  difficulty: 'easy' | 'medium' | 'hard';
  summaryVi: string;
  hintVi: string;
  verified: boolean;
}
