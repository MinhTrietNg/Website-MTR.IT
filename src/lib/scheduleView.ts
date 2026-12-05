import type { ExamPriority } from '@/content/practice-types';
import {
  DROP_REASON_LABEL,
  PULLED_LABEL,
  buildSchedule,
  resolvePrereqKeys,
  slowDown,
  topicKey,
  type DroppedTopic,
  type Schedule,
  type ScheduleInput,
  type ScheduleTopic,
} from '@/lib/schedule';
import { HOURS_MAX, topicInfo, type LearnerProfile } from '@/lib/learnerProfile';

/**
 * Logic thuần của màn hình "Lịch học": nối hồ sơ học sinh với bộ xếp lịch,
 * tóm tắt lịch, tìm tuần hiện tại, đánh dấu chủ đề đã học và xuất văn bản.
 */

export const PRIORITY_LABEL: Record<ExamPriority, string> = {
  high: 'Phải nắm',
  medium: 'Nên học',
  low: 'Học thêm nếu dư giờ',
};

const RANK: Record<ExamPriority, number> = { high: 0, medium: 1, low: 2 };

/** Nhãn phần của chủ đề chia qua nhiều tuần. */
export const partLabel = (part: number, total: number): string =>
  `buổi ${part}/${total} của chủ đề này`;

/** Giờ của tuần: tuần đầy chỉ ghi "h giờ", tuần chưa đầy ghi "h/g giờ". */
export function weekHoursLabel(w: { hours: number; capacity: number }): string {
  return w.hours >= w.capacity - 1e-9
    ? `${formatHours(w.hours)} giờ`
    : `${formatHours(w.hours)}/${formatHours(w.capacity)} giờ`;
}

/** Chủ đề bị bỏ, sắp theo ưu tiên giảm dần (Phải nắm trước), giữ thứ tự gốc. */
export function sortDropped(list: readonly DroppedTopic[]): DroppedTopic[] {
  return list
    .map((d, i) => ({ d, i }))
    .sort((a, b) => RANK[a.d.priority] - RANK[b.d.priority] || a.i - b.i)
    .map((x) => x.d);
}

/** Khóa các chủ đề có mặt ở ít nhất một tuần của lịch. */
export function scheduledKeys(s: Schedule): Set<string> {
  const out = new Set<string>();
  for (const w of s.weeks) for (const it of w.items) out.add(topicKey(it.subjectId, it.topicId));
  return out;
}

export interface SlowDownChange {
  /** Số chủ đề có trong lịch cũ mà lịch mới không còn tuần nào chứa. */
  removed: number;
  droppedBefore: number;
  droppedAfter: number;
}

/**
 * Chênh lệch thật giữa hai lịch trước và sau khi giảm giờ. Không dùng
 * `newlyDropped` của `slowDown`: chủ đề học dở (đã có buổi ở tuần trước) bị cắt
 * phần còn lại vẫn nằm trong lịch, nên đếm nó là "bỏ thêm" sẽ lệch với số chủ
 * đề trong lịch.
 */
export function slowDownChange(before: Schedule, after: Schedule): SlowDownChange {
  const next = scheduledKeys(after);
  let removed = 0;
  for (const k of scheduledKeys(before)) if (!next.has(k)) removed += 1;
  return {
    removed,
    droppedBefore: before.dropped.length,
    droppedAfter: after.dropped.length,
  };
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Số giờ kiểu Việt Nam: tối đa một chữ số thập phân, dấu phẩy. */
export function formatHours(h: number): string {
  const r = Math.round(h * 10) / 10;
  return String(r).replace('.', ',');
}

/** Tên hiển thị của một chủ đề; khóa lạ thì trả lại khóa. */
export function defaultTitle(subjectId: string, topicId: string): string {
  const key = topicKey(subjectId, topicId);
  const info = topicInfo(key);
  return info ? `${info.subjectTitle} / ${info.topicTitle}` : key;
}

// ---------- Đầu vào ----------

type ProfileForSchedule = Pick<LearnerProfile, 'exam' | 'weeks' | 'hoursPerWeek' | 'known'>;

/** Dựng đầu vào cho `buildSchedule` từ hồ sơ và danh sách chủ đề ứng viên. */
export function scheduleInputFromProfile(
  p: ProfileForSchedule,
  topics: readonly ScheduleTopic[],
): ScheduleInput {
  return {
    exam: p.exam,
    weeks: p.weeks,
    hoursPerWeek: p.hoursPerWeek,
    known: [...p.known],
    topics,
  };
}

export interface ProfileSchedule {
  schedule: Schedule;
  /** Lịch gốc, chưa áp lần "chậm" nào. */
  base: Schedule;
  /** Chủ đề bị bỏ thêm ở lần "chậm" cuối cùng. */
  newlyDropped: DroppedTopic[];
}

/** Xếp lịch cho hồ sơ, áp lần lượt các lần "Em đang chậm" đã lưu. */
export function scheduleForProfile(
  p: ProfileForSchedule & Pick<LearnerProfile, 'slowDowns'>,
  topics: readonly ScheduleTopic[],
): ProfileSchedule {
  const base = buildSchedule(scheduleInputFromProfile(p, topics));
  let schedule = base;
  let newlyDropped: DroppedTopic[] = [];
  for (const w of p.slowDowns ?? []) {
    const r = slowDown(schedule, w);
    schedule = r.schedule;
    newlyDropped = r.newlyDropped;
  }
  return { schedule, base, newlyDropped };
}

// ---------- Tóm tắt ----------

export interface ScheduleSummary {
  /** Số tuần có ít nhất một mục. */
  weeksUsed: number;
  /** Tổng số tuần của lịch. */
  weeks: number;
  /** Tổng giờ đã xếp. */
  hoursPlanned: number;
  /** Số chủ đề khác nhau đã xếp. */
  topicCount: number;
  /** Số chủ đề bị bỏ. */
  dropped: number;
  droppedByPriority: Record<ExamPriority, number>;
}

export function summarizeSchedule(s: Schedule): ScheduleSummary {
  const keys = new Set<string>();
  let hours = 0;
  let used = 0;
  for (const w of s.weeks) {
    if (w.items.length) used += 1;
    hours += w.hours;
    for (const it of w.items) keys.add(topicKey(it.subjectId, it.topicId));
  }
  const droppedByPriority: Record<ExamPriority, number> = { high: 0, medium: 0, low: 0 };
  for (const d of s.dropped) droppedByPriority[d.priority] += 1;
  return {
    weeksUsed: used,
    weeks: s.weeks.length,
    hoursPlanned: Math.round(hours * 1e6) / 1e6,
    topicCount: keys.size,
    dropped: s.dropped.length,
    droppedByPriority,
  };
}

/** Chủ đề mức Phải nắm bị bỏ vì thiếu giờ (chu trình thì thêm giờ cũng không cứu). */
export function droppedHigh(s: Schedule): DroppedTopic[] {
  return s.dropped.filter((d) => d.priority === 'high' && d.reason !== 'chu-trinh');
}

/**
 * Số giờ mỗi tuần nhỏ nhất (số nguyên, trừ khi giờ hiện tại đã đủ) để lịch
 * chứa hết chủ đề Phải nắm: thử `buildSchedule` với giờ tăng dần từ giờ hiện
 * tại tới `maxHours`. Đã đủ thì trả giờ hiện tại; vượt `maxHours` thì `null`.
 */
export function hoursToFitHigh(
  input: ScheduleInput,
  maxHours: number = HOURS_MAX,
  build: (hoursPerWeek: number) => Schedule = (h) =>
    buildSchedule({ ...input, hoursPerWeek: h }),
): number | null {
  // `build` cho phép xếp lại kèm các lần "chậm" đã lưu.
  const fits = (h: number) => droppedHigh(build(h)).length === 0;
  if (fits(input.hoursPerWeek)) return input.hoursPerWeek;
  for (let h = Math.floor(input.hoursPerWeek) + 1; h <= maxHours; h++) {
    if (fits(h)) return h;
  }
  return null;
}

// ---------- Tuần hiện tại ----------

export type WeekStatus = 'truoc' | 'trong' | 'sau';

export interface CurrentWeek {
  /** Tuần nên mở sẵn, luôn trong [1, weeks]. */
  index: number;
  /** `truoc`: chưa tới tuần 1; `sau`: đã qua tuần cuối. */
  status: WeekStatus;
}

/**
 * Tuần hiện tại tính từ ngày lưu hồ sơ: ngày 0–6 là tuần 1, ngày 7–13 là
 * tuần 2… Ngày lưu sai dạng hay ở tương lai thì coi như chưa tới tuần 1.
 */
export function currentWeek(
  startIso: string | undefined,
  weeks: number,
  now: Date = new Date(),
): CurrentWeek {
  const last = Math.max(1, Math.floor(weeks));
  const start = startIso ? Date.parse(startIso) : Number.NaN;
  const diff = now.getTime() - start;
  if (Number.isNaN(diff) || diff < 0) return { index: 1, status: 'truoc' };
  const index = Math.floor(diff / DAY_MS / 7) + 1;
  if (index > last) return { index: last, status: 'sau' };
  return { index, status: 'trong' };
}

/**
 * Số giờ mỗi tuần đang áp dụng: sức chứa của tuần hiện tại, đã tính các lần giảm
 * giờ. Qua tuần cuối thì lấy tuần cuối (không quay về số giờ gốc của hồ sơ); lịch
 * không có tuần nào thì trả `fallback`.
 */
export function appliedHours(s: Schedule, week: CurrentWeek, fallback: number): number {
  const at = Math.min(week.index, s.weeks.length) - 1;
  return s.weeks[at]?.capacity ?? fallback;
}

// ---------- Đã học ----------

export type IsDone = (subjectId: string, topicId: string) => boolean;

/** Khóa các chủ đề có trong lịch và đã đánh dấu học xong theo tiến độ. */
export function doneTopicKeys(s: Schedule, isDone: IsDone): Set<string> {
  const out = new Set<string>();
  for (const w of s.weeks) {
    for (const it of w.items) {
      if (isDone(it.subjectId, it.topicId)) out.add(topicKey(it.subjectId, it.topicId));
    }
  }
  return out;
}

// ---------- Xuất văn bản ----------

export interface TextOptions {
  heading?: string;
  title?: (subjectId: string, topicId: string) => string;
  isDone?: IsDone;
}

/** Lịch dạng văn bản thuần để sao chép: mỗi tuần một khối, mỗi mục một dòng. */
export function scheduleToText(s: Schedule, opts: TextOptions = {}): string {
  const title = opts.title ?? defaultTitle;
  const isDone = opts.isDone ?? (() => false);
  const sum = summarizeSchedule(s);
  const lines: string[] = [];
  if (opts.heading) lines.push(opts.heading);
  lines.push(
    `${sum.weeks} tuần · ${formatHours(sum.hoursPlanned)} giờ · ${sum.topicCount} chủ đề`,
  );
  for (const w of s.weeks) {
    lines.push('');
    lines.push(`Tuần ${w.index} · ${weekHoursLabel(w)} · ${w.items.length} chủ đề`);
    if (!w.items.length) lines.push('- (trống)');
    for (const it of w.items) {
      const tags = [PRIORITY_LABEL[it.priority]];
      if (it.partOf) tags.push(partLabel(it.partOf.part, it.partOf.total));
      if (it.pulled) tags.push(PULLED_LABEL);
      const done = isDone(it.subjectId, it.topicId) ? ' ✓ đã học' : '';
      lines.push(
        `- ${title(it.subjectId, it.topicId)}: ${formatHours(it.hours)} giờ ` +
          `[${tags.join(', ')}]${done}`,
      );
    }
  }
  if (s.dropped.length) {
    lines.push('');
    lines.push(`Chưa xếp được (${s.dropped.length}):`);
    for (const d of sortDropped(s.dropped)) {
      const why = d.reason === 'thieu-thoi-gian' ? '' : `, ${DROP_REASON_LABEL[d.reason]}`;
      lines.push(
        `- ${title(d.subjectId, d.topicId)}: ${formatHours(d.hours)} giờ ` +
          `[${PRIORITY_LABEL[d.priority]}]${why}`,
      );
    }
  }
  return lines.join('\n');
}

// ---------- Cảnh báo chưa xếp được ----------

/**
 * Nối tên chủ đề trong ngoặc kép: “A”, “B” và “C”. Quá `max` tên thì cắt bớt
 * và ghi "và N chủ đề khác".
 */
export function joinTitles(titles: readonly string[], max = 5): string {
  const q = titles.map((t) => `“${t}”`);
  if (q.length > max) {
    return `${q.slice(0, max).join(', ')} và ${q.length - max} chủ đề khác`;
  }
  if (q.length <= 1) return q.join('');
  return `${q.slice(0, -1).join(', ')} và ${q[q.length - 1]}`;
}

export interface UnscheduledNoticeInput {
  weeks: number;
  /** Số giờ mỗi tuần đang áp dụng. */
  hoursPerWeek: number;
  /** Số chủ đề chưa xếp được. */
  dropped: number;
  /** Tên các chủ đề Phải nắm chưa xếp được. */
  highTitles: readonly string[];
  /**
   * Dữ liệu ưu tiên của các chủ đề Phải nắm chưa xếp: tên và các kỳ thi (nhãn,
   * kỳ thi đang chọn đứng đầu) mà chủ đề được gán mức Phải nắm. Bỏ trống thì
   * không thêm câu lý do.
   */
  highExams?: readonly { title: string; exams: readonly string[] }[];
  /**
   * Giờ mỗi tuần đủ xếp mọi chủ đề Phải nắm (`hoursToFitHigh`); `null` khi vượt
   * `maxHours`; `undefined` khi không tính (ví dụ đang giảm giờ).
   */
  needHours?: number | null;
  maxHours: number;
  examLabel: string;
}

export interface UnscheduledNotice {
  title: string;
  /** Các câu giải thích, mỗi phần tử một câu. */
  lines: string[];
}

/** Nối nhãn: "A", "A và B", "A, B và C". */
const joinLabels = (xs: readonly string[]): string =>
  xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} và ${xs[xs.length - 1]}`;

/**
 * Câu lý do lấy từ dữ liệu ưu tiên của chủ đề (kỳ thi nào gán mức Phải nắm),
 * tối đa 3 chủ đề; có dấu cách ở đầu để nối sau câu trước. Không có dữ liệu thì
 * trả chuỗi rỗng.
 */
function highReason(list: readonly { title: string; exams: readonly string[] }[]): string {
  const shown = list.filter((t) => t.exams.length > 0).slice(0, 3);
  if (!shown.length) return '';
  const parts = shown.map((t) => `“${t.title}” ở mức Phải nắm với ${joinLabels(t.exams)}`);
  const more = list.length > shown.length ? ' (và các chủ đề còn lại)' : '';
  return ` Theo dữ liệu ưu tiên của từng chủ đề, ${parts.join('; ')}${more}.`;
}

/**
 * Lời cảnh báo khi lịch không chứa hết chủ đề. Nói rõ đây là phần nằm ngoài số
 * tuần đã chọn (không phải dự đoán kết quả thi), nêu tên chủ đề Phải nắm bị thiếu
 * và số giờ mỗi tuần cần thêm để xếp đủ chúng.
 */
export function unscheduledNotice(i: UnscheduledNoticeInput): UnscheduledNotice {
  const h = formatHours(i.hoursPerWeek);
  const title =
    `Với ${h} giờ/tuần trong ${i.weeks} tuần, ` +
    `${i.dropped} chủ đề nằm ngoài lịch em đã chọn.`;
  const lines = [
    'Đây chỉ là phần chưa có chỗ trong số tuần em chọn, không có nghĩa là em sẽ ' +
      'trượt. Em vẫn học được các chủ đề này khi có thêm thời gian.',
  ];
  const n = i.highTitles.length;
  if (n === 0) return { title, lines };
  lines.push(
    `Trong đó có ${n} chủ đề mức Phải nắm: ${joinTitles(i.highTitles)}. ` +
      `“Phải nắm” là mức ưu tiên cao nhất mà lộ trình gán cho chủ đề với kỳ thi ` +
      `${i.examLabel}.` +
      highReason(i.highExams ?? []),
  );
  if (i.needHours === null) {
    lines.push(
      `Kể cả ${formatHours(i.maxHours)} giờ/tuần cũng chưa xếp đủ chúng; ` +
        'em cần thêm tuần học.',
    );
  } else if (i.needHours !== undefined && i.needHours > i.hoursPerWeek + 1e-9) {
    lines.push(
      `Để xếp đủ ${n} chủ đề này, em cần ${formatHours(i.needHours)} giờ mỗi tuần, ` +
        `tức thêm ${formatHours(i.needHours - i.hoursPerWeek)} giờ mỗi tuần.`,
    );
  }
  return { title, lines };
}

// ---------- Vì sao học tuần này ----------

export interface WhyOptions {
  title: (subjectId: string, topicId: string) => string;
  examLabel: string;
}

const PART_OF_EXAM: Record<ExamPriority, string> = {
  high: 'thuộc phần Phải nắm của kỳ thi',
  medium: 'thuộc phần Nên học của kỳ thi',
  low: 'là phần học thêm cho kỳ thi',
};

/**
 * Một dòng ngắn cho mỗi tuần có chủ đề, nói vì sao học các chủ đề đó: là tiên
 * quyết của chủ đề nào trong lịch, hoặc thuộc mức ưu tiên nào của kỳ thi. Sinh từ
 * tiên quyết và mức ưu tiên đã có, không cần viết tay. Khóa là `ScheduleWeek.index`.
 */
export function weekReasons(s: Schedule, opts: WhyOptions): Map<number, string> {
  const prereqOf = resolvePrereqKeys(s.input.topics);
  // Chủ đề cần `p`, theo thứ tự xuất hiện đầu tiên trong lịch.
  const needs = new Map<string, string[]>();
  const seen = new Set<string>();
  const order: { key: string; subjectId: string; topicId: string }[] = [];
  for (const w of s.weeks) {
    for (const it of w.items) {
      const key = topicKey(it.subjectId, it.topicId);
      if (seen.has(key)) continue;
      seen.add(key);
      order.push({ key, subjectId: it.subjectId, topicId: it.topicId });
    }
  }
  for (const t of order) {
    for (const p of prereqOf.get(t.key) ?? []) {
      if (!seen.has(p)) continue;
      const list = needs.get(p) ?? [];
      list.push(t.key);
      needs.set(p, list);
    }
  }
  const nameOf = (key: string): string => {
    const i = key.indexOf('/');
    return opts.title(key.slice(0, i), key.slice(i + 1));
  };

  const out = new Map<number, string>();
  for (const w of s.weeks) {
    const clauses: string[] = [];
    const plain = new Map<string, string[]>();
    const done = new Set<string>();
    for (const it of w.items) {
      const key = topicKey(it.subjectId, it.topicId);
      if (done.has(key)) continue;
      done.add(key);
      const name = opts.title(it.subjectId, it.topicId);
      const dependents = needs.get(key) ?? [];
      const exam = it.pulled ? '' : `${PART_OF_EXAM[it.priority]} ${opts.examLabel}`;
      if (dependents.length) {
        const of = joinTitles(dependents.map(nameOf), 2);
        clauses.push(`“${name}” ${exam ? `${exam}, ` : ''}là tiên quyết của ${of}`);
      } else {
        const why = exam || 'được thêm vào vì là tiên quyết trong lộ trình';
        plain.set(why, [...(plain.get(why) ?? []), name]);
      }
    }
    for (const [why, names] of plain) clauses.push(`${joinTitles(names, 3)} ${why}`);
    if (clauses.length) out.set(w.index, `Vì sao: ${clauses.join('; ')}.`);
  }
  return out;
}

/** Ba cách nói "tuần này là nền cho chủ đề ở tuần sau", dùng lần lượt. */
const LEADS_TO: readonly ((name: string, week: number) => string)[] = [
  (name, week) => `Nền cho “${name}” ở tuần ${week}.`,
  (name, week) => `Cần xong trước khi sang “${name}” (tuần ${week}).`,
  (name, week) => `Chuẩn bị cho “${name}”, học ở tuần ${week}.`,
];

/**
 * Một dòng tóm tắt lý do cho mỗi tuần có chủ đề, luôn hiện kể cả khi tuần đang
 * đóng; lời đầy đủ nằm ở `weekReasons`. Ưu tiên nói tuần này mở đường cho chủ đề
 * nào ở tuần sau (đổi cách nói giữa các tuần để không lặp cùng một câu), rồi tới
 * học tiếp chủ đề dở, rồi tới mức ưu tiên. Khóa là `ScheduleWeek.index`.
 */
export function weekSummaries(s: Schedule, opts: WhyOptions): Map<number, string> {
  const prereqOf = resolvePrereqKeys(s.input.topics);
  const firstWeek = new Map<string, number>();
  for (const w of s.weeks) {
    for (const it of w.items) {
      const key = topicKey(it.subjectId, it.topicId);
      if (!firstWeek.has(key)) firstWeek.set(key, w.index);
    }
  }
  const out = new Map<number, string>();
  let lead = 0;
  for (const w of s.weeks) {
    if (!w.items.length) continue;
    const here = new Set(w.items.map((it) => topicKey(it.subjectId, it.topicId)));
    // Chủ đề đầu tiên ở tuần sau cần một chủ đề của tuần này.
    let next: { key: string; week: number } | undefined;
    for (const [key, week] of firstWeek) {
      if (week <= w.index || next) continue;
      if ((prereqOf.get(key) ?? []).some((p) => here.has(p))) next = { key, week };
    }
    if (next) {
      const i = next.key.indexOf('/');
      const name = opts.title(next.key.slice(0, i), next.key.slice(i + 1));
      out.set(w.index, LEADS_TO[lead % LEADS_TO.length](name, next.week));
      lead++;
      continue;
    }
    const first = w.items[0];
    if (w.items.every((it) => it.partOf && it.partOf.part > 1)) {
      out.set(w.index, `Học tiếp “${opts.title(first.subjectId, first.topicId)}”.`);
      continue;
    }
    const count = { high: 0, medium: 0, low: 0, pulled: 0 };
    for (const key of here) {
      const it = w.items.find((x) => topicKey(x.subjectId, x.topicId) === key);
      if (it) count[it.pulled ? 'pulled' : it.priority]++;
    }
    const parts = (['high', 'medium', 'low'] as const)
      .filter((p) => count[p] > 0)
      .map((p) => `${count[p]} chủ đề ${PRIORITY_LABEL[p]}`);
    if (count.pulled) parts.push(`${count.pulled} tiên quyết kéo theo`);
    out.set(
      w.index,
      parts.length === 1 && count.high > 0
        ? `Phần Phải nắm của kỳ thi ${opts.examLabel}.`
        : `Gồm ${parts.join(', ')}.`,
    );
  }
  return out;
}

// ---------- Bài kho đề làm được ----------

/** Phần của một bài kho đề cần để xếp vào lịch. */
export interface ExamRef {
  id: string;
  title: string;
  /** Id chủ đề trong roadmap (hoặc khóa "subjectId/topicId"). */
  prerequisites: readonly string[];
}

export interface ExamUnlocks {
  /** Làm được ngay: mọi tiên quyết đã biết. */
  now: ExamRef[];
  /** `ScheduleWeek.index` → bài làm được sau khi xong tuần đó. */
  byWeek: Map<number, ExamRef[]>;
  /** Hết lịch vẫn thiếu tiên quyết (chủ đề bị bỏ hoặc học dở). */
  later: ExamRef[];
}

/**
 * Tuần đầu tiên làm được mỗi bài kho đề: tuần mà mọi chủ đề tiên quyết của bài
 * đã biết sẵn hoặc đã học đủ giờ trong lịch. Tiên quyết không có trong danh sách
 * chủ đề thì bỏ qua, giống `resolvePrereqKeys`.
 */
export function examUnlocks(s: Schedule, exams: readonly ExamRef[]): ExamUnlocks {
  const known = new Set(s.input.known);
  const hoursOf = new Map<string, number>();
  const byId = new Map<string, string>();
  for (const t of s.input.topics) {
    const key = topicKey(t.subjectId, t.topicId);
    if (!hoursOf.has(key)) hoursOf.set(key, Math.max(0, t.hours));
    if (!byId.has(t.topicId)) byId.set(t.topicId, key);
  }
  // Tuần học xong mỗi chủ đề: tuần của buổi cuối, khi đã đủ giờ.
  const learnt = new Map<string, number>();
  const doneAt = new Map<string, number>();
  for (const w of s.weeks) {
    for (const it of w.items) {
      const key = topicKey(it.subjectId, it.topicId);
      const h = (learnt.get(key) ?? 0) + it.hours;
      learnt.set(key, h);
      if (h >= (hoursOf.get(key) ?? 0) - 1e-6) doneAt.set(key, w.index);
    }
  }

  const out: ExamUnlocks = { now: [], byWeek: new Map(), later: [] };
  for (const e of exams) {
    let week = 0;
    for (const p of e.prerequisites) {
      const key = p.includes('/') ? (hoursOf.has(p) ? p : undefined) : byId.get(p);
      if (key === undefined || known.has(key)) continue;
      week = Math.max(week, doneAt.get(key) ?? Number.POSITIVE_INFINITY);
    }
    if (week === 0) out.now.push(e);
    else if (!Number.isFinite(week)) out.later.push(e);
    else out.byWeek.set(week, [...(out.byWeek.get(week) ?? []), e]);
  }
  return out;
}
