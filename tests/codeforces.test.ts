import { describe, expect, it } from 'vitest';
import {
  CF_HANDLE_KEY,
  cfErrorMessage,
  checkHandle,
  clearHandle,
  codeforcesProblems,
  describeSync,
  fetchAccepted,
  matchSolved,
  mergeSolved,
  parseUserStatus,
  problemKeyFromUrl,
  readHandle,
  userStatusUrl,
  writeHandle,
  type CfErrorKind,
  type FetchLike,
  type SiteProblem,
} from '@/lib/codeforces';
import {
  LocalStore,
  MemoryStorage,
  exportBackup,
  importBackup,
  solvedProblemId,
} from '@/lib/store';

/* ---------- Dữ liệu giả ---------- */

function submission(contestId: number | undefined, index: string, verdict: string) {
  return {
    id: 1,
    contestId,
    problem: { contestId, index, name: 'Bài giả', type: 'PROGRAMMING' },
    verdict,
  };
}

const OK_BODY = {
  status: 'OK',
  result: [
    submission(1472, 'E', 'WRONG_ANSWER'),
    submission(1472, 'E', 'OK'),
    submission(816, 'B', 'TIME_LIMIT_EXCEEDED'),
    submission(958, 'e2', 'OK'),
    submission(undefined, '100', 'OK'),
    submission(4, 'A', 'OK'),
  ],
};

const SITE: SiteProblem[] = [
  {
    subjectId: 'algo-basics',
    problemId: 'codeforces-1472E',
    url: 'https://codeforces.com/contest/1472/problem/E',
  },
  {
    subjectId: 'algo-basics',
    problemId: 'codeforces-816B',
    url: 'https://codeforces.com/contest/816/problem/B',
  },
  {
    subjectId: 'advanced',
    problemId: 'codeforces-958E2',
    url: 'https://codeforces.com/problemset/problem/958/E2',
  },
  { subjectId: 'dp', problemId: 'cses-1633', url: 'https://cses.fi/problemset/task/1633' },
];

/** `fetch` giả: ghi lại lời gọi, trả về thân và mã trạng thái cho trước. */
function fakeFetch(status: number, body: string) {
  const calls: Array<{ url: string; init: Parameters<FetchLike>[1] }> = [];
  const impl: FetchLike = async (url, init) => {
    calls.push({ url, init });
    return { status, text: async () => body };
  };
  return { impl, calls };
}

function newStore(start = 1000): LocalStore {
  let t = start;
  return new LocalStore({ storage: new MemoryStorage(), clientId: 'c1', now: () => t++ });
}

/* ---------- Handle ---------- */

describe('kiểm handle', () => {
  it('nhận handle hợp lệ và bỏ khoảng trắng hai đầu', () => {
    expect(checkHandle('  tourist ')).toEqual({ ok: true, handle: 'tourist' });
    expect(checkHandle('-is-this_fft.1')).toEqual({ ok: true, handle: '-is-this_fft.1' });
    expect(checkHandle('a'.repeat(24)).ok).toBe(true);
  });

  it('chặn handle sai dạng, có câu báo tiếng Việt', () => {
    const bad = [
      '',
      '   ',
      'ab',
      'a'.repeat(25),
      'nguyễn_văn',
      'hai tu',
      'a@b.com',
      'https://codeforces.com/profile/tourist',
      'x&handle=y',
      null,
      42,
    ];
    for (const raw of bad) {
      const check = checkHandle(raw);
      expect(check.ok, String(raw)).toBe(false);
      if (!check.ok) expect(check.message.length).toBeGreaterThan(10);
    }
  });

  it('handle sai dạng thì không gọi mạng ở tầng dựng URL', () => {
    expect(userStatusUrl('tourist')).toBe(
      'https://codeforces.com/api/user.status?handle=tourist',
    );
    // Dù có ký tự lạ lọt vào, URL vẫn chỉ mang đúng một tham số.
    const url = new URL(userStatusUrl('a&b=c d'));
    expect([...url.searchParams.keys()]).toEqual(['handle']);
    expect(url.searchParams.get('handle')).toBe('a&b=c d');
  });

  it('lưu, đọc và gỡ handle; giá trị hỏng coi như chưa có', () => {
    const storage = new MemoryStorage();
    expect(readHandle(storage)).toBeNull();
    writeHandle(storage, 'tourist');
    expect(storage.getItem(CF_HANDLE_KEY)).toBe('tourist');
    expect(readHandle(storage)).toBe('tourist');
    clearHandle(storage);
    expect(storage.getItem(CF_HANDLE_KEY)).toBeNull();
    storage.setItem(CF_HANDLE_KEY, 'có dấu cách');
    expect(readHandle(storage)).toBeNull();
  });
});

/* ---------- Mã bài ---------- */

describe('mã bài từ đường dẫn', () => {
  it('đọc cả ba kiểu đường dẫn, không phân biệt hoa thường của index', () => {
    expect(problemKeyFromUrl('https://codeforces.com/contest/1472/problem/E')).toBe('1472/E');
    expect(problemKeyFromUrl('https://codeforces.com/problemset/problem/958/E2')).toBe(
      '958/E2',
    );
    expect(problemKeyFromUrl('https://codeforces.com/gym/102001/problem/c/')).toBe(
      '102001/C',
    );
    expect(problemKeyFromUrl('https://www.codeforces.com/contest/4/problem/A?x=1')).toBe(
      '4/A',
    );
  });

  it('bỏ qua đường dẫn không phải bài Codeforces', () => {
    const bad = [
      'https://cses.fi/problemset/task/1633',
      'https://codeforces.com/contest/1472',
      'https://codeforces.com.evil.example/contest/1/problem/A',
      'https://evil.example/codeforces.com/contest/1/problem/A',
      'javascript:alert(1)',
      'không phải url',
      '',
      undefined,
    ];
    for (const url of bad) expect(problemKeyFromUrl(url), String(url)).toBeNull();
  });
});

/* ---------- Đọc JSON ---------- */

describe('đọc danh sách bài nộp', () => {
  it('chỉ lấy bài có verdict OK và có contestId', () => {
    const parsed = parseUserStatus(OK_BODY);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect([...parsed.accepted].sort()).toEqual(['1472/E', '4/A', '958/E2']);
    expect(parsed.submissions).toBe(6);
  });

  it('tài khoản chưa nộp bài nào là hợp lệ', () => {
    expect(parseUserStatus({ status: 'OK', result: [] })).toEqual({
      ok: true,
      accepted: new Set(),
      submissions: 0,
    });
  });

  it('API trả FAILED: phân biệt không tồn tại, giới hạn tần suất, lỗi khác', () => {
    const cases: Array<[string | undefined, CfErrorKind]> = [
      ['handle: User with handle abc_xyz not found', 'not-found'],
      ['Call limit exceeded', 'rate-limit'],
      ['Internal error', 'api-error'],
      [undefined, 'api-error'],
    ];
    for (const [comment, error] of cases) {
      expect(parseUserStatus({ status: 'FAILED', comment })).toEqual({ ok: false, error });
    }
  });

  it('JSON lạ: báo dữ liệu không đọc được, không ném lỗi', () => {
    const strange: unknown[] = [
      null,
      undefined,
      'OK',
      42,
      [],
      {},
      { status: 'OK' },
      { status: 'OK', result: 'nhiều' },
      { status: 'OK', result: { 0: submission(1, 'A', 'OK') } },
      { status: 'KHAC', result: [] },
      { status: 'OK', result: [1, 'x', null, { problem: 3 }] },
      { status: 'OK', result: [{ problem: { contestId: '4', index: 'A' }, verdict: 'OK' }] },
    ];
    for (const json of strange) {
      expect(parseUserStatus(json), JSON.stringify(json)).toEqual({
        ok: false,
        error: 'bad-response',
      });
    }
  });

  it('dòng hỏng lẫn trong dữ liệu tốt thì chỉ bỏ dòng đó', () => {
    const parsed = parseUserStatus({
      status: 'OK',
      result: [null, { problem: {} }, submission(4, 'A', 'OK'), { verdict: 'OK' }],
    });
    expect(parsed).toEqual({ ok: true, accepted: new Set(['4/A']), submissions: 1 });
  });
});

/* ---------- Gọi mạng (giả) ---------- */

describe('tra bài nộp bằng fetch giả', () => {
  it('gọi đúng một địa chỉ, không kèm cookie hay referrer', async () => {
    const { impl, calls } = fakeFetch(200, JSON.stringify(OK_BODY));
    const out = await fetchAccepted('tourist', { fetchImpl: impl });
    expect(out.ok).toBe(true);
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('https://codeforces.com/api/user.status?handle=tourist');
    expect(calls[0].init).toMatchObject({
      method: 'GET',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
    expect(Object.keys(calls[0].init).sort()).toEqual([
      'cache',
      'credentials',
      'method',
      'referrerPolicy',
      'signal',
    ]);
  });

  it('handle không tồn tại: API trả FAILED kèm mã 400', async () => {
    const body = JSON.stringify({
      status: 'FAILED',
      comment: 'handle: User with handle khong_co not found',
    });
    const out = await fetchAccepted('khong_co', { fetchImpl: fakeFetch(400, body).impl });
    expect(out).toEqual({ ok: false, error: 'not-found' });
  });

  it('lỗi mạng: fetch ném lỗi', async () => {
    const impl: FetchLike = async () => {
      throw new TypeError('Failed to fetch');
    };
    expect(await fetchAccepted('tourist', { fetchImpl: impl })).toEqual({
      ok: false,
      error: 'network',
    });
  });

  it('hết giờ: dừng chờ và hủy yêu cầu', async () => {
    let signal: AbortSignal | undefined;
    const impl: FetchLike = (_url, init) => {
      signal = init.signal;
      return new Promise(() => {
        // Không bao giờ trả lời.
      });
    };
    const out = await fetchAccepted('tourist', { fetchImpl: impl, timeoutMs: 10 });
    expect(out).toEqual({ ok: false, error: 'timeout' });
    expect(signal?.aborted).toBe(true);
  });

  it('hết giờ khi fetch tự ném AbortError lúc bị hủy', async () => {
    const impl: FetchLike = (_url, init) =>
      new Promise((_resolve, reject) => {
        init.signal.addEventListener('abort', () => reject(new Error('AbortError')));
      });
    const out = await fetchAccepted('tourist', { fetchImpl: impl, timeoutMs: 10 });
    expect(out).toEqual({ ok: false, error: 'timeout' });
  });

  it('bị giới hạn tần suất: qua JSON hoặc qua mã 429/503 với thân HTML', async () => {
    const limited = JSON.stringify({ status: 'FAILED', comment: 'Call limit exceeded' });
    const bodies: Array<[number, string]> = [
      [503, limited],
      [429, '<html>Too Many Requests</html>'],
      [503, '<html>Service Unavailable</html>'],
    ];
    for (const [status, body] of bodies) {
      const out = await fetchAccepted('tourist', { fetchImpl: fakeFetch(status, body).impl });
      expect(out, `${status}`).toEqual({ ok: false, error: 'rate-limit' });
    }
  });

  it('JSON lạ hoặc thân không phải JSON: báo dữ liệu không đọc được', async () => {
    const bodies = ['', '<html>bảo trì</html>', '{"status":"OK"', '[]', '{"status":"OK"}'];
    for (const body of bodies) {
      const out = await fetchAccepted('tourist', { fetchImpl: fakeFetch(200, body).impl });
      expect(out, body).toEqual({ ok: false, error: 'bad-response' });
    }
  });

  it('mỗi loại lỗi có câu báo tiếng Việt riêng', () => {
    const kinds: CfErrorKind[] = [
      'not-found',
      'rate-limit',
      'network',
      'timeout',
      'bad-response',
      'api-error',
    ];
    const texts = kinds.map((k) => cfErrorMessage(k, 'abc_xyz'));
    expect(new Set(texts).size).toBe(kinds.length);
    for (const t of texts) expect(t).toMatch(/Codeforces/);
    expect(texts[0]).toContain('"abc_xyz"');
  });
});

/* ---------- Khớp và hợp nhất ---------- */

describe('khớp bài và hợp nhất vào tiến độ', () => {
  const accepted = new Set(['1472/E', '958/E2', '4/A']);

  it('chỉ khớp bài Codeforces của trang theo contestId + index', () => {
    expect(codeforcesProblems(SITE).map((p) => p.key)).toEqual([
      '1472/E',
      '816/B',
      '958/E2',
    ]);
    expect(matchSolved(accepted, SITE).map((p) => p.problemId)).toEqual([
      'codeforces-1472E',
      'codeforces-958E2',
    ]);
    expect(matchSolved(new Set(), SITE)).toEqual([]);
  });

  it('đánh dấu bài khớp, lần sau không ghi lại', () => {
    const store = newStore();
    const matched = matchSolved(accepted, SITE);
    const first = mergeSolved(store, matched, 5_000);
    expect(first.added.map((p) => p.problemId)).toEqual([
      'codeforces-1472E',
      'codeforces-958E2',
    ]);
    expect(first.kept).toBe(0);
    expect(store.get('solvedProblems', 'algo-basics/codeforces-1472E')).toEqual({
      subjectId: 'algo-basics',
      problemId: 'codeforces-1472E',
      via: 'codeforces',
      solvedAt: 5_000,
    });
    const before = store.snapshot('solvedProblems');
    const again = mergeSolved(store, matched, 9_000);
    expect(again).toEqual({ added: [], kept: 2 });
    expect(store.snapshot('solvedProblems')).toEqual(before);
  });

  it('không gỡ và không sửa dấu học sinh đã tự tích', () => {
    const store = newStore();
    const manual = {
      subjectId: 'algo-basics',
      problemId: 'codeforces-816B',
      via: 'manual' as const,
      solvedAt: 100,
    };
    const manualMatched = { ...manual, problemId: 'codeforces-1472E' };
    store.put('solvedProblems', solvedProblemId('algo-basics', 'codeforces-816B'), manual);
    store.put(
      'solvedProblems',
      solvedProblemId('algo-basics', 'codeforces-1472E'),
      manualMatched,
    );
    // Codeforces không liệt kê 816B là đã qua; 1472E thì có.
    const out = mergeSolved(store, matchSolved(accepted, SITE), 5_000);
    expect(out.added.map((p) => p.problemId)).toEqual(['codeforces-958E2']);
    expect(out.kept).toBe(1);
    expect(store.get('solvedProblems', 'algo-basics/codeforces-816B')).toEqual(manual);
    expect(store.get('solvedProblems', 'algo-basics/codeforces-1472E')).toEqual(
      manualMatched,
    );
    // Lần đồng bộ sau không khớp bài nào cũng không làm mất gì.
    mergeSolved(store, [], 6_000);
    expect(store.list('solvedProblems')).toHaveLength(3);
  });

  it('đồng bộ lỗi thì kho không đổi', async () => {
    const store = newStore();
    mergeSolved(store, matchSolved(accepted, SITE), 5_000);
    const before = store.snapshot('solvedProblems');
    const out = await fetchAccepted('tourist', {
      fetchImpl: fakeFetch(200, 'không phải json').impl,
    });
    expect(out.ok).toBe(false);
    expect(store.snapshot('solvedProblems')).toEqual(before);
  });

  it('bài đã qua đi theo bản sao lưu', () => {
    const store = newStore();
    mergeSolved(store, matchSolved(accepted, SITE), 5_000);
    const target = new LocalStore({ storage: new MemoryStorage(), clientId: 'c2' });
    const report = importBackup(target, JSON.stringify(exportBackup(store)));
    expect(report.stats.solvedProblems).toEqual({ added: 2, updated: 0, unchanged: 0 });
    expect(target.snapshot('solvedProblems')).toEqual(store.snapshot('solvedProblems'));
  });

  it('câu báo kết quả', () => {
    expect(describeSync(2, 3, 63)).toBe(
      'Đã đánh dấu thêm 2 bài đã qua. Handle này đã nộp đúng 3/63 bài Codeforces của trang.',
    );
    expect(describeSync(0, 3, 63)).toMatch(/^Không có bài mới để đánh dấu\./);
    expect(describeSync(0, 0, 63)).toMatch(/^Chưa thấy bài nào trong 63 bài/);
  });
});
