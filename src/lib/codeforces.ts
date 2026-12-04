/**
 * Nối handle Codeforces: kiểm handle, dựng URL, đọc danh sách bài nộp, khớp
 * với bài luyện của trang và hợp nhất vào kho "bài đã qua".
 *
 * Không đụng DOM; hàm gọi mạng nhận `fetch` qua tham số để test bằng dữ liệu
 * giả. Thứ duy nhất rời khỏi máy là handle, gửi tới đúng một địa chỉ
 * (`CF_USER_STATUS_ENDPOINT`), không kèm cookie hay địa chỉ trang đang mở.
 */
import {
  solvedProblemId,
  type SolvedProblem,
  type StorageLike,
} from '@/lib/store';

/* ---------- Handle ---------- */

/** Khóa lưu handle trong bộ lưu trữ cục bộ. */
export const CF_HANDLE_KEY = 'mtr.codeforces.handle';

export const CF_HANDLE_MIN = 3;
export const CF_HANDLE_MAX = 24;

const HANDLE_RE = /^[A-Za-z0-9_.-]+$/;

/** Kết quả kiểm handle: handle đã chuẩn hóa, hoặc câu báo lỗi cho học sinh. */
export type HandleCheck = { ok: true; handle: string } | { ok: false; message: string };

/**
 * Kiểm handle trước khi gọi mạng.
 *
 * Parameters
 * ----------
 * raw : unknown
 *     Chuỗi học sinh gõ (hoặc giá trị đọc từ bộ lưu trữ).
 *
 * Returns
 * -------
 * HandleCheck
 *     Handle đã bỏ khoảng trắng hai đầu nếu hợp lệ: 3–24 ký tự gồm chữ cái
 *     không dấu, chữ số, `_`, `-`, `.`.
 */
export function checkHandle(raw: unknown): HandleCheck {
  const handle = typeof raw === 'string' ? raw.trim() : '';
  if (handle.length === 0) {
    return { ok: false, message: 'Em chưa nhập handle Codeforces.' };
  }
  if (handle.length < CF_HANDLE_MIN || handle.length > CF_HANDLE_MAX) {
    return {
      ok: false,
      message: `Handle Codeforces dài từ ${CF_HANDLE_MIN} đến ${CF_HANDLE_MAX} ký tự; em kiểm tra lại.`,
    };
  }
  if (!HANDLE_RE.test(handle)) {
    return {
      ok: false,
      message:
        'Handle chỉ gồm chữ cái không dấu, chữ số, gạch dưới, gạch ngang hoặc dấu chấm, ' +
        'không có khoảng trắng. Em nhập tên tài khoản, không phải đường dẫn hay email.',
    };
  }
  return { ok: true, handle };
}

/** Handle đã lưu, hoặc `null` nếu chưa có hay giá trị lưu không hợp lệ. */
export function readHandle(storage: StorageLike): string | null {
  let raw: string | null = null;
  try {
    raw = storage.getItem(CF_HANDLE_KEY);
  } catch {
    raw = null;
  }
  const check = checkHandle(raw);
  return check.ok ? check.handle : null;
}

/** Lưu handle (đã qua `checkHandle`). */
export function writeHandle(storage: StorageLike, handle: string): void {
  try {
    storage.setItem(CF_HANDLE_KEY, handle);
  } catch {
    // Không lưu được: handle chỉ còn trong phiên này.
  }
}

/** Gỡ handle đã lưu; không đụng tới các bài đã đánh dấu. */
export function clearHandle(storage: StorageLike): void {
  try {
    storage.removeItem(CF_HANDLE_KEY);
  } catch {
    // Không có gì để gỡ.
  }
}

/* ---------- URL và mã bài ---------- */

/** Địa chỉ duy nhất được gọi. */
export const CF_USER_STATUS_ENDPOINT = 'https://codeforces.com/api/user.status';

/** URL tra bài nộp của một handle đã kiểm hợp lệ. */
export function userStatusUrl(handle: string): string {
  return `${CF_USER_STATUS_ENDPOINT}?handle=${encodeURIComponent(handle)}`;
}

/** Mã bài dùng để so khớp: `<contestId>/<index viết hoa>`, ví dụ `1472/E`. */
export function problemKey(contestId: number, index: string): string {
  return `${contestId}/${index.toUpperCase()}`;
}

const CF_HOSTS = new Set(['codeforces.com', 'www.codeforces.com', 'm.codeforces.com']);
const PROBLEM_PATHS = [
  /^\/(?:contest|gym)\/(\d+)\/problem\/([A-Za-z][A-Za-z0-9]{0,3})\/?$/,
  /^\/problemset\/problem\/(\d+)\/([A-Za-z][A-Za-z0-9]{0,3})\/?$/,
];

/**
 * Mã bài suy từ đường dẫn bài trên Codeforces.
 *
 * Returns
 * -------
 * str or None
 *     `null` nếu không phải đường dẫn bài của Codeforces.
 */
export function problemKeyFromUrl(url: unknown): string | null {
  if (typeof url !== 'string') return null;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  if (!CF_HOSTS.has(parsed.hostname.toLowerCase())) return null;
  for (const re of PROBLEM_PATHS) {
    const m = re.exec(parsed.pathname);
    if (m) return problemKey(Number(m[1]), m[2]);
  }
  return null;
}

/* ---------- Lỗi ---------- */

/** Loại lỗi khi đồng bộ. */
export type CfErrorKind =
  | 'not-found'
  | 'rate-limit'
  | 'network'
  | 'timeout'
  | 'bad-response'
  | 'api-error';

/** Câu báo lỗi tiếng Việt cho học sinh. */
export function cfErrorMessage(kind: CfErrorKind, handle: string): string {
  switch (kind) {
    case 'not-found':
      return (
        `Codeforces không có tài khoản nào tên "${handle}". ` +
        'Em xem lại chính tả, kể cả gạch dưới và chữ số.'
      );
    case 'rate-limit':
      return 'Codeforces đang giới hạn số lần hỏi. Em chờ khoảng một phút rồi bấm lại.';
    case 'timeout':
      return 'Codeforces trả lời quá lâu nên trang đã dừng chờ. Em thử lại sau ít phút.';
    case 'network':
      return 'Không kết nối được tới Codeforces. Em kiểm tra mạng rồi thử lại.';
    case 'bad-response':
      return (
        'Codeforces trả về dữ liệu trang không đọc được (có thể bên đó đang bảo trì). ' +
        'Em thử lại sau.'
      );
    case 'api-error':
      return 'Codeforces báo lỗi khi tra bài nộp. Em thử lại sau ít phút.';
  }
}

/* ---------- Đọc JSON trả về ---------- */

/** Kết quả đọc danh sách bài nộp. */
export type StatusParse =
  | {
      ok: true;
      /** Mã các bài có ít nhất một lần nộp được chấp nhận. */
      accepted: Set<string>;
      /** Số lần nộp đọc được. */
      submissions: number;
    }
  | { ok: false; error: CfErrorKind };

function isObj(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function failedKind(comment: unknown): CfErrorKind {
  const text = typeof comment === 'string' ? comment.toLowerCase() : '';
  if (text.includes('not found')) return 'not-found';
  if (text.includes('limit')) return 'rate-limit';
  return 'api-error';
}

/**
 * Đọc nội dung đã parse của `user.status`.
 *
 * Parameters
 * ----------
 * json : unknown
 *     Dữ liệu chưa tin cậy.
 *
 * Returns
 * -------
 * StatusParse
 *     Tập mã bài có verdict `OK`. Từng dòng hỏng bị bỏ qua; nếu cả danh sách
 *     không có dòng nào đọc được thì coi là dữ liệu lạ.
 */
export function parseUserStatus(json: unknown): StatusParse {
  if (!isObj(json)) return { ok: false, error: 'bad-response' };
  if (json.status === 'FAILED') return { ok: false, error: failedKind(json.comment) };
  if (json.status !== 'OK' || !Array.isArray(json.result)) {
    return { ok: false, error: 'bad-response' };
  }
  const accepted = new Set<string>();
  let submissions = 0;
  for (const row of json.result) {
    if (!isObj(row) || !isObj(row.problem)) continue;
    const { contestId, index } = row.problem;
    // Bài ngoài kỳ thi (kho acmsguru) không có contestId: đọc được nhưng không khớp.
    if (contestId !== undefined && !Number.isInteger(contestId)) continue;
    if (typeof index !== 'string' || index.length === 0) continue;
    submissions += 1;
    if (row.verdict === 'OK' && typeof contestId === 'number' && contestId > 0) {
      accepted.add(problemKey(contestId, index));
    }
  }
  if (json.result.length > 0 && submissions === 0) {
    return { ok: false, error: 'bad-response' };
  }
  return { ok: true, accepted, submissions };
}

/* ---------- Gọi mạng ---------- */

/** Phần của `fetch` mà module cần; tiêm được để test không gọi mạng thật. */
export type FetchLike = (
  url: string,
  init: {
    method: 'GET';
    signal: AbortSignal;
    credentials: 'omit';
    referrerPolicy: 'no-referrer';
    cache: 'no-store';
  },
) => Promise<{ status: number; text: () => Promise<string> }>;

/** Thời gian chờ mặc định, ms. */
export const CF_TIMEOUT_MS = 20_000;

export interface FetchOptions {
  /** Mặc định `globalThis.fetch`. */
  fetchImpl?: FetchLike;
  timeoutMs?: number;
}

type Settled =
  | { done: true; status: number; body: string }
  | { done: false; aborted: boolean };

/**
 * Tra các bài đã nộp đúng của một handle.
 *
 * Parameters
 * ----------
 * handle : str
 *     Handle đã qua `checkHandle`.
 * options : FetchOptions
 *     `fetch` thay thế và thời gian chờ.
 *
 * Returns
 * -------
 * StatusParse
 *     Không bao giờ ném: lỗi mạng, hết giờ, bị giới hạn tần suất và dữ liệu
 *     lạ đều trả về dạng `{ ok: false, error }`.
 */
export async function fetchAccepted(
  handle: string,
  options: FetchOptions = {},
): Promise<StatusParse> {
  const fetchImpl =
    options.fetchImpl ?? (globalThis as { fetch?: FetchLike }).fetch?.bind(globalThis);
  if (!fetchImpl) return { ok: false, error: 'network' };
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<Settled>((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve({ done: false, aborted: true });
    }, options.timeoutMs ?? CF_TIMEOUT_MS);
  });
  const work = (async (): Promise<Settled> => {
    const res = await fetchImpl(userStatusUrl(handle), {
      method: 'GET',
      signal: controller.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
    });
    return { done: true, status: res.status, body: await res.text() };
  })().catch((): Settled => ({ done: false, aborted: controller.signal.aborted }));

  const out = await Promise.race([work, timeout]);
  if (timer !== undefined) clearTimeout(timer);
  if (!out.done) return { ok: false, error: out.aborted ? 'timeout' : 'network' };

  let json: unknown;
  try {
    json = JSON.parse(out.body) as unknown;
  } catch {
    json = undefined;
  }
  const parsed = parseUserStatus(json);
  // Bị chặn tần suất ở tầng ngoài API: thân trả về thường là HTML, không phải JSON.
  if (!parsed.ok && parsed.error === 'bad-response') {
    if (out.status === 429 || out.status === 503) return { ok: false, error: 'rate-limit' };
  }
  return parsed;
}

/* ---------- Khớp với bài của trang ---------- */

/** Dữ liệu tối thiểu của một bài luyện trên trang. */
export interface SiteProblem {
  subjectId: string;
  /** `Problem.id` trong problems.json. */
  problemId: string;
  url: string;
}

/** Các bài của trang có đường dẫn bài Codeforces, kèm mã bài. */
export function codeforcesProblems<P extends SiteProblem>(
  problems: readonly P[],
): Array<{ problem: P; key: string }> {
  const out: Array<{ problem: P; key: string }> = [];
  for (const problem of problems) {
    const key = problemKeyFromUrl(problem.url);
    if (key !== null) out.push({ problem, key });
  }
  return out;
}

/**
 * Các bài của trang mà handle đã nộp đúng.
 *
 * Parameters
 * ----------
 * accepted : set of str
 *     Mã bài (`problemKey`) có verdict `OK`.
 * problems : list of SiteProblem
 *     Bài luyện của trang, mọi nguồn; bài không thuộc Codeforces bị bỏ qua.
 */
export function matchSolved<P extends SiteProblem>(
  accepted: ReadonlySet<string>,
  problems: readonly P[],
): P[] {
  return codeforcesProblems(problems)
    .filter((p) => accepted.has(p.key))
    .map((p) => p.problem);
}

/* ---------- Hợp nhất vào tiến độ ---------- */

/** Phần của kho mà việc hợp nhất cần. */
export interface SolvedStoreLike {
  get(name: 'solvedProblems', id: string): SolvedProblem | undefined;
  put(name: 'solvedProblems', id: string, data: SolvedProblem): unknown;
}

/** Kết quả hợp nhất. */
export interface SolvedMerge<P> {
  /** Bài vừa được đánh dấu thêm. */
  added: P[];
  /** Số bài khớp đã có dấu từ trước (giữ nguyên). */
  kept: number;
}

/**
 * Đánh dấu "đã qua" cho các bài khớp. Chỉ thêm, không sửa và không gỡ: bài
 * đã có dấu (học sinh tự tích hay lần đồng bộ trước) được giữ nguyên, kể cả
 * khi lần này Codeforces không còn liệt kê bài đó.
 *
 * Raises
 * ------
 * Error
 *     Kho không ghi được; các bài ghi trước đó vẫn còn.
 */
export function mergeSolved<P extends SiteProblem>(
  store: SolvedStoreLike,
  matched: readonly P[],
  now: number,
): SolvedMerge<P> {
  const added: P[] = [];
  let kept = 0;
  const seen = new Set<string>();
  for (const p of matched) {
    const id = solvedProblemId(p.subjectId, p.problemId);
    if (seen.has(id)) continue;
    seen.add(id);
    if (store.get('solvedProblems', id) !== undefined) {
      kept += 1;
      continue;
    }
    store.put('solvedProblems', id, {
      subjectId: p.subjectId,
      problemId: p.problemId,
      via: 'codeforces',
      solvedAt: now,
    });
    added.push(p);
  }
  return { added, kept };
}

/**
 * Câu báo kết quả một lần đồng bộ.
 *
 * Parameters
 * ----------
 * added : int
 *     Số bài vừa đánh dấu thêm.
 * matched : int
 *     Số bài của trang mà handle đã nộp đúng.
 * total : int
 *     Số bài Codeforces trong kho bài luyện của trang.
 */
export function describeSync(added: number, matched: number, total: number): string {
  if (matched === 0) {
    return (
      `Chưa thấy bài nào trong ${total} bài Codeforces của trang được nộp đúng ` +
      'bằng handle này.'
    );
  }
  const sum = `Handle này đã nộp đúng ${matched}/${total} bài Codeforces của trang.`;
  if (added === 0) return `Không có bài mới để đánh dấu. ${sum}`;
  return `Đã đánh dấu thêm ${added} bài đã qua. ${sum}`;
}
