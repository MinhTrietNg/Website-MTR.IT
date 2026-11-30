import { getOrderedTopics, getRoadmap } from '@/content';
import type { QuizQuestion } from '@/content/practice-types';
import { subjects } from '@/content/subjects';

/**
 * Hồ sơ học của trang "Lộ trình của em": kỳ thi mục tiêu, quỹ thời gian, những
 * gì đã học và kết quả bài chẩn đoán. Lưu ở localStorage khóa `mtr.profile`,
 * bọc trong `{ version, profile }` để đổi cấu trúc về sau không đọc nhầm.
 */
export type ExamTarget = 'hsg9' | 'hsg12' | 'voi';
export type Pace = 'cham' | 'vua' | 'nhanh';

export interface DiagnosticResult {
  /** Lựa chọn của từng câu; `null` là "chưa học phần này" (tính sai). */
  answers: (number | null)[];
  /** Số câu đúng. */
  score: number;
  /** Mức 0–5, xem `diagnosticLevel`. */
  level: number;
  /** Thời điểm làm bài, chuỗi ISO. */
  at: string;
}

export interface LearnerProfile {
  exam: ExamTarget;
  grade: number;
  weeks: number;
  hoursPerWeek: number;
  /** Chủ đề đã vững, dạng `subjectId/topicId`. */
  known: string[];
  pace: Pace;
  diagnostic?: DiagnosticResult;
  /** Thời điểm bắt đầu lịch học (chuỗi ISO); bản lưu cũ không có. */
  savedAt?: string;
  /** Các tuần học sinh bấm "Em đang chậm", theo thứ tự bấm; bản lưu cũ không có. */
  slowDowns?: number[];
}

/** Một câu của bài chẩn đoán: câu trắc nghiệm cộng ba trường định vị. */
export interface DiagnosticQuestion extends QuizQuestion {
  id: string;
  subject: string;
  topic: string;
  level: number;
}

export const PROFILE_KEY = 'mtr.profile';
export const PROFILE_VERSION = 1;
export const MAX_LEVEL = 5;

export const EXAM_LABEL: Record<ExamTarget, string> = {
  hsg9: 'HSG lớp 9',
  hsg12: 'HSG THPT',
  voi: 'VOI (HSG Quốc gia)',
};

export const PACE_LABEL: Record<Pace, string> = {
  cham: 'Chậm, em cần đọc kỹ và làm nhiều ví dụ',
  vua: 'Vừa',
  nhanh: 'Nhanh, em nắm bài mới khá dễ',
};

/** Mô tả ngắn cho từng mức chẩn đoán. */
export const LEVEL_LABEL: readonly string[] = [
  'Mới bắt đầu',
  'Nắm cú pháp C++ cơ bản',
  'Vững mảng và ước lượng độ phức tạp',
  'Vững kỹ thuật nền tảng: cộng dồn, tìm kiếm nhị phân, tham lam',
  'Làm được đồ thị và quy hoạch động cơ bản',
  'Sẵn sàng cho phần nâng cao',
];

/** Hai chuyên đề nền tảng có ô tích "đã học" trong biểu mẫu. */
export const FORM_SUBJECTS = ['cpp-basics', 'algo-basics'] as const;

export const GRADE_MIN = 6;
export const GRADE_MAX = 12;
export const WEEKS_MIN = 1;
export const WEEKS_MAX = 104;
export const HOURS_MIN = 1;
export const HOURS_MAX = 40;

// ---------- Khóa chủ đề ----------

export const topicKey = (subjectId: string, topicId: string): string =>
  `${subjectId}/${topicId}`;

/** Tên chuyên đề và chủ đề của một khóa; khóa lạ thì `undefined`. */
export function topicInfo(
  key: string,
): { subjectTitle: string; topicTitle: string } | undefined {
  const [subjectId, topicId, extra] = key.split('/');
  if (!subjectId || !topicId || extra !== undefined) return undefined;
  const subject = subjects.find((s) => s.id === subjectId);
  const topic = getRoadmap(subjectId).topics.find((t) => t.id === topicId);
  if (!subject || !topic) return undefined;
  return { subjectTitle: subject.title, topicTitle: topic.title };
}

export const isTopicKey = (key: string): boolean => topicInfo(key) !== undefined;

/** Sắp khóa theo thứ tự học (chuyên đề rồi chủ đề), bỏ khóa lạ và khóa trùng. */
export function sortKnown(keys: Iterable<string>): string[] {
  const set = new Set(keys);
  const out: string[] = [];
  for (const s of subjects) {
    for (const t of getOrderedTopics(s.id)) {
      const k = topicKey(s.id, t.id);
      if (set.has(k)) out.push(k);
    }
  }
  return out;
}

export interface StageGroup {
  id: string;
  title: string;
  topics: { key: string; title: string }[];
}

/** Các chặng của một chuyên đề kèm chủ đề, để dựng ô tích theo nhóm. */
export function stageGroups(subjectId: string): StageGroup[] {
  const { stages } = getRoadmap(subjectId);
  const ordered = getOrderedTopics(subjectId);
  return [...stages]
    .sort((a, b) => a.order - b.order)
    .map((st) => ({
      id: st.id,
      title: st.title,
      topics: ordered
        .filter((t) => t.stage === st.id)
        .map((t) => ({ key: topicKey(subjectId, t.id), title: t.title })),
    }))
    .filter((g) => g.topics.length > 0);
}

// ---------- Kiểm hợp lệ từng trường ----------

const EXAMS: readonly ExamTarget[] = ['hsg9', 'hsg12', 'voi'];
const PACES: readonly Pace[] = ['cham', 'vua', 'nhanh'];

export function checkExam(v: unknown): string | null {
  return EXAMS.includes(v as ExamTarget) ? null : 'Em chọn một kỳ thi mục tiêu.';
}

export function checkGrade(v: unknown, exam?: unknown): string | null {
  if (typeof v !== 'number' || !Number.isInteger(v))
    return 'Em chọn lớp đang học.';
  if (v < GRADE_MIN || v > GRADE_MAX)
    return `Lớp phải từ ${GRADE_MIN} tới ${GRADE_MAX}.`;
  if (exam === 'hsg9' && v > 9)
    return 'Kỳ thi HSG lớp 9 dành cho học sinh lớp 9 trở xuống.';
  return null;
}

export function checkWeeks(v: unknown): string | null {
  if (typeof v !== 'number' || !Number.isInteger(v))
    return 'Số tuần phải là số nguyên, ví dụ 12.';
  if (v < WEEKS_MIN || v > WEEKS_MAX)
    return `Số tuần phải từ ${WEEKS_MIN} tới ${WEEKS_MAX}.`;
  return null;
}

export function checkHours(v: unknown): string | null {
  if (typeof v !== 'number' || !Number.isFinite(v))
    return 'Số giờ mỗi tuần phải là một số, ví dụ 6.';
  if (v < HOURS_MIN || v > HOURS_MAX)
    return `Số giờ mỗi tuần phải từ ${HOURS_MIN} tới ${HOURS_MAX}.`;
  return null;
}

export function checkPace(v: unknown): string | null {
  return PACES.includes(v as Pace) ? null : 'Em chọn tốc độ học của mình.';
}

export function checkKnown(v: unknown): string | null {
  if (!Array.isArray(v) || !v.every((x) => typeof x === 'string'))
    return 'Danh sách chủ đề đã học không hợp lệ.';
  const bad = v.find((k) => !isTopicKey(k));
  return bad === undefined ? null : `Không tìm thấy chủ đề "${bad}".`;
}

// ---------- Biểu mẫu ----------

/** Giá trị thô của biểu mẫu: ô số giữ nguyên chuỗi người dùng gõ. */
export interface ProfileForm {
  exam: string;
  grade: string;
  weeks: string;
  hoursPerWeek: string;
  pace: string;
  known: string[];
}

export type ProfileField = keyof ProfileForm;
export type ProfileErrors = Partial<Record<ProfileField, string>>;
export type ProfileBase = Omit<LearnerProfile, 'diagnostic'>;

export const EMPTY_FORM: ProfileForm = {
  exam: '',
  grade: '',
  weeks: '',
  hoursPerWeek: '',
  pace: '',
  known: [],
};

/** Chuỗi số: rỗng hay có ký tự lạ thì `NaN` (không để `Number('')` thành 0). */
function toNumber(s: string): number {
  const t = s.trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : Number.NaN;
}

/** Điền biểu mẫu từ hồ sơ đã lưu (cho nút làm lại). */
export function profileToForm(p: ProfileBase): ProfileForm {
  return {
    exam: p.exam,
    grade: String(p.grade),
    weeks: String(p.weeks),
    hoursPerWeek: String(p.hoursPerWeek),
    pace: p.pace,
    known: [...p.known],
  };
}

/**
 * Kiểm cả biểu mẫu. Hợp lệ thì trả `value`; không thì `errors` có thông báo
 * cho từng ô sai (theo thứ tự ô trên trang).
 */
export function validateForm(form: ProfileForm): {
  errors: ProfileErrors;
  value?: ProfileBase;
} {
  const grade = toNumber(form.grade);
  const weeks = toNumber(form.weeks);
  const hoursPerWeek = toNumber(form.hoursPerWeek);
  const errors: ProfileErrors = {};
  const checks: [ProfileField, string | null][] = [
    ['exam', checkExam(form.exam)],
    ['grade', form.grade.trim() ? checkGrade(grade, form.exam) : 'Em chọn lớp đang học.'],
    [
      'weeks',
      form.weeks.trim() ? checkWeeks(weeks) : 'Em nhập số tuần còn lại tới kỳ thi.',
    ],
    [
      'hoursPerWeek',
      form.hoursPerWeek.trim()
        ? checkHours(hoursPerWeek)
        : 'Em nhập số giờ có thể học mỗi tuần.',
    ],
    ['pace', checkPace(form.pace)],
    ['known', checkKnown(form.known)],
  ];
  for (const [field, msg] of checks) if (msg) errors[field] = msg;
  if (Object.keys(errors).length > 0) return { errors };
  return {
    errors,
    value: {
      exam: form.exam as ExamTarget,
      grade,
      weeks,
      hoursPerWeek,
      pace: form.pace as Pace,
      known: sortKnown(form.known),
    },
  };
}

// ---------- Chấm bài chẩn đoán ----------

const diagnosticFiles = import.meta.glob<{
  version: number;
  questions: DiagnosticQuestion[];
}>('../content/diagnostic.json', { import: 'default', eager: true });

/** Mười câu chẩn đoán theo thứ tự trong file. */
export function getDiagnosticQuestions(): DiagnosticQuestion[] {
  return diagnosticFiles['../content/diagnostic.json']?.questions ?? [];
}

/** Đúng/sai từng câu; câu bỏ trống (`null`, thiếu) tính sai. */
export function markAnswers(
  questions: readonly Pick<DiagnosticQuestion, 'answer'>[],
  answers: readonly (number | null | undefined)[],
): boolean[] {
  return questions.map((q, i) => answers[i] != null && answers[i] === q.answer);
}

/**
 * Mức chẩn đoán: mức cao nhất L sao cho ở MỖI mức 1..L học sinh đúng ít nhất
 * 2/3 số câu của mức đó. Không đạt mức 1 thì 0. Mức không có câu nào coi như
 * đạt (không chặn các mức sau).
 */
export function diagnosticLevel(
  questions: readonly Pick<DiagnosticQuestion, 'level'>[],
  correct: readonly boolean[],
): number {
  let level = 0;
  for (let l = 1; l <= MAX_LEVEL; l++) {
    let total = 0;
    let ok = 0;
    questions.forEach((q, i) => {
      if (q.level !== l) return;
      total += 1;
      if (correct[i]) ok += 1;
    });
    // So sánh số nguyên để tránh sai số của 2/3.
    if (3 * ok < 2 * total) break;
    level = l;
  }
  return level;
}

/** Chấm cả bài: số câu đúng, mức và đúng/sai từng câu. */
export function scoreDiagnostic(
  questions: readonly DiagnosticQuestion[],
  answers: readonly (number | null)[],
): { score: number; level: number; correct: boolean[] } {
  const correct = markAnswers(questions, answers);
  return {
    score: correct.filter(Boolean).length,
    level: diagnosticLevel(questions, correct),
    correct,
  };
}

/**
 * Gợi ý danh sách "đã vững" từ bài chẩn đoán: chủ đề của mọi câu trả lời đúng.
 * Với câu đúng ở mức không vượt quá `level` (không phải đoán may), thêm các
 * chủ đề nhập môn đứng trước nó theo thứ tự học trong cùng chuyên đề, tức chủ
 * đề có độ khó không quá mức của câu.
 */
export function suggestKnown(
  questions: readonly DiagnosticQuestion[],
  answers: readonly (number | null)[],
  level: number,
): string[] {
  const correct = markAnswers(questions, answers);
  const out = new Set<string>();
  questions.forEach((q, i) => {
    if (!correct[i]) return;
    out.add(topicKey(q.subject, q.topic));
    if (q.level > level) return;
    const ordered = getOrderedTopics(q.subject);
    const at = ordered.findIndex((t) => t.id === q.topic);
    for (const t of ordered.slice(0, Math.max(at, 0))) {
      if (t.difficulty <= q.level) out.add(topicKey(q.subject, t.id));
    }
  });
  return sortKnown(out);
}

/** Gói kết quả chẩn đoán để lưu vào hồ sơ. */
export function buildDiagnostic(
  questions: readonly DiagnosticQuestion[],
  answers: readonly (number | null)[],
  now: Date = new Date(),
): DiagnosticResult {
  const { score, level } = scoreDiagnostic(questions, answers);
  const full = questions.map((_, i) => answers[i] ?? null);
  return { answers: full, score, level, at: now.toISOString() };
}

// ---------- Hiển thị đề câu hỏi ----------

export type PromptPart = { kind: 'text'; text: string } | { kind: 'code'; code: string };

/** Đoạn code nội dòng đủ dài để tách thành khối riêng (nhiều lệnh hoặc nhiều dòng). */
const isBlockCode = (s: string): boolean =>
  s.includes('\n') || (s.includes(';') && s.length >= 25);

/**
 * Xuống dòng một đoạn code viết liền: sau `;` ngoài ngoặc tròn, sau `{ ` và
 * trước ` }` của khối lệnh (ngoặc nhọn khởi tạo mảng `{1, 2}` giữ nguyên), thụt
 * lề theo độ sâu khối.
 */
export function formatSnippet(code: string): string {
  if (code.includes('\n')) return code;
  const lines: string[] = [];
  let cur = '';
  let paren = 0;
  let depth = 0;
  const push = () => {
    const t = cur.trim();
    if (t) lines.push('  '.repeat(Math.max(depth, 0)) + t);
    cur = '';
  };
  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    if (c === '(') paren += 1;
    if (c === ')') paren = Math.max(paren - 1, 0);
    if (c === '}' && code[i - 1] === ' ' && paren === 0) {
      push();
      depth -= 1;
      cur = '}';
      push();
      continue;
    }
    cur += c;
    if (paren > 0) continue;
    if (c === ';') push();
    else if (c === '{' && code[i + 1] === ' ') {
      push();
      depth += 1;
    }
  }
  push();
  return lines.join('\n');
}

/** Tách đề thành phần chữ (định dạng nội dòng) và khối code nhiều lệnh. */
export function splitPrompt(prompt: string): PromptPart[] {
  const parts: PromptPart[] = [];
  const re = /`([^`]+)`/g;
  let last = 0;
  let text = '';
  for (let m = re.exec(prompt); m; m = re.exec(prompt)) {
    if (!isBlockCode(m[1])) continue;
    text += prompt.slice(last, m.index);
    if (text.trim()) parts.push({ kind: 'text', text: text.trim() });
    parts.push({ kind: 'code', code: formatSnippet(m[1]) });
    text = '';
    last = m.index + m[0].length;
  }
  text += prompt.slice(last);
  if (text.trim()) parts.push({ kind: 'text', text: text.trim() });
  return parts;
}

// ---------- Bài học tiếp theo ----------

const EXAM_RANK: Record<ExamTarget, number> = { hsg9: 0, hsg12: 1, voi: 2 };
const TOPIC_RANK: Record<string, number> = { thcs: 0, thpt: 1, voi: 2 };

/**
 * Chủ đề đầu tiên chưa vững theo thứ tự học (chuyên đề rồi chủ đề), bỏ qua chủ
 * đề vượt tầm kỳ thi mục tiêu. Đã vững hết thì `undefined`.
 */
export function nextTopic(
  p: Pick<LearnerProfile, 'exam' | 'known'>,
): { subjectId: string; topicId: string; title: string } | undefined {
  const known = new Set(p.known);
  for (const s of subjects) {
    for (const t of getOrderedTopics(s.id)) {
      if (known.has(topicKey(s.id, t.id))) continue;
      if ((TOPIC_RANK[t.level ?? 'thcs'] ?? 0) > EXAM_RANK[p.exam]) continue;
      return { subjectId: s.id, topicId: t.id, title: t.title };
    }
  }
  return undefined;
}

// ---------- Đọc/ghi localStorage ----------

function parseDiagnostic(v: unknown): DiagnosticResult | undefined {
  if (v === null || typeof v !== 'object') return undefined;
  const o = v as Record<string, unknown>;
  const answers = o.answers;
  if (
    !Array.isArray(answers) ||
    !answers.every((a) => a === null || (typeof a === 'number' && Number.isInteger(a)))
  )
    return undefined;
  const { score, level, at } = o;
  if (typeof score !== 'number' || !Number.isInteger(score) || score < 0) return undefined;
  if (typeof level !== 'number' || !Number.isInteger(level)) return undefined;
  if (level < 0 || level > MAX_LEVEL) return undefined;
  if (typeof at !== 'string') return undefined;
  return { answers: answers as (number | null)[], score, level, at };
}

/** Đọc hồ sơ từ chuỗi đã lưu; sai version, sai dạng hay hỏng JSON thì `null`. */
export function parseProfile(raw: string | null): LearnerProfile | null {
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    if (v === null || typeof v !== 'object') return null;
    const box = v as Record<string, unknown>;
    if (box.version !== PROFILE_VERSION) return null;
    const p = box.profile;
    if (p === null || typeof p !== 'object') return null;
    const o = p as Record<string, unknown>;
    if (
      checkExam(o.exam) ||
      checkGrade(o.grade, o.exam) ||
      checkWeeks(o.weeks) ||
      checkHours(o.hoursPerWeek) ||
      checkPace(o.pace)
    )
      return null;
    // Chủ đề đã bị đổi tên hay xóa khỏi lộ trình: bỏ đi, giữ phần còn lại.
    const known = Array.isArray(o.known)
      ? sortKnown(o.known.filter((k): k is string => typeof k === 'string'))
      : [];
    const profile: LearnerProfile = {
      exam: o.exam as ExamTarget,
      grade: o.grade as number,
      weeks: o.weeks as number,
      hoursPerWeek: o.hoursPerWeek as number,
      known,
      pace: o.pace as Pace,
    };
    const diagnostic = parseDiagnostic(o.diagnostic);
    if (diagnostic) profile.diagnostic = diagnostic;
    // Hai trường tùy chọn của lịch học: sai dạng thì bỏ, không làm hỏng hồ sơ.
    if (typeof o.savedAt === 'string' && !Number.isNaN(Date.parse(o.savedAt)))
      profile.savedAt = o.savedAt;
    if (Array.isArray(o.slowDowns)) {
      const weeks = o.slowDowns.filter(
        (w): w is number =>
          typeof w === 'number' && Number.isInteger(w) && w >= 1 && w <= WEEKS_MAX,
      );
      if (weeks.length) profile.slowDowns = weeks;
    }
    return profile;
  } catch {
    return null;
  }
}

export const serializeProfile = (p: LearnerProfile): string =>
  JSON.stringify({ version: PROFILE_VERSION, profile: p });

type ReadStore = Pick<Storage, 'getItem'>;
type WriteStore = Pick<Storage, 'setItem' | 'removeItem'>;

/** localStorage nếu dùng được; trình duyệt chặn thì `null`. */
function localStore(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Đọc hồ sơ đã lưu (kho bị chặn hay bản lưu hỏng thì coi như chưa có). */
export function readProfile(store: ReadStore | null = localStore()): LearnerProfile | null {
  try {
    return store ? parseProfile(store.getItem(PROFILE_KEY)) : null;
  } catch {
    return null;
  }
}

/** Ghi hồ sơ; trả `false` nếu không lưu được (chế độ riêng tư, hết chỗ). */
export function writeProfile(
  p: LearnerProfile,
  store: WriteStore | null = localStore(),
): boolean {
  try {
    if (!store) return false;
    store.setItem(PROFILE_KEY, serializeProfile(p));
    return true;
  } catch {
    return false;
  }
}

/** Xóa hồ sơ đã lưu; lỗi thì bỏ qua. */
export function clearProfile(store: WriteStore | null = localStore()): void {
  try {
    store?.removeItem(PROFILE_KEY);
  } catch {
    // Không xóa được thì lần sau vẫn đọc lại bản cũ, không làm vỡ trang.
  }
}
