import { describe, expect, it } from 'vitest';
import {
  CF_HANDLE_KEY,
  cfErrorMessage,
  checkHandle,
  clearHandle,
  codeforcesProblems,
  createSingleFlight,
  describeForget,
  describeSync,
  fetchAccepted,
  matchSolved,
  mergeSolved,
  parseUserStatus,
  problemKeyFromUrl,
  readHandle,
  removeSynced,
  syncFailureMessage,
  syncSolved,
  userStatusUrl,
  writeHandle,
  type CfErrorKind,
  type FetchLike,
  type SiteProblem,
  type StatusParse,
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
    expect(calls[0].init.redirect).toBe('error');
    expect(Object.keys(calls[0].init).sort()).toEqual([
      'cache',
      'credentials',
      'method',
      'redirect',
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

  it('mã 429/503 thắng nội dung: câu chữ trong comment đổi vẫn phân loại đúng', async () => {
    const bodies = [
      JSON.stringify({ status: 'FAILED', comment: 'Quá nhiều yêu cầu' }),
      JSON.stringify({ status: 'FAILED', comment: 'handle: User not found' }),
      JSON.stringify(OK_BODY),
      '',
    ];
    for (const status of [429, 503]) {
      for (const body of bodies) {
        const out = await fetchAccepted('tourist', {
          fetchImpl: fakeFetch(status, body).impl,
        });
        expect(out, `${status} ${body.slice(0, 30)}`).toEqual({
          ok: false,
          error: 'rate-limit',
        });
      }
    }
  });

  it('FAILED nêu tham số handle: coi là không có tài khoản dù câu chữ đổi', () => {
    expect(
      parseUserStatus({ status: 'FAILED', comment: 'handle: Khong co nguoi dung' }),
    ).toEqual({ ok: false, error: 'not-found' });
  });

  it('thân vượt trần: dừng đọc giữa chừng và hủy yêu cầu', async () => {
    const chunk = new TextEncoder().encode('x'.repeat(40));
    let reads = 0;
    let signal: AbortSignal | undefined;
    const impl: FetchLike = async (_url, init) => {
      signal = init.signal;
      return {
        status: 200,
        text: async () => {
          throw new Error('không được đọc cả thân');
        },
        body: {
          getReader: () => ({
            read: async () => {
              reads += 1;
              return { done: false, value: chunk };
            },
          }),
        },
      };
    };
    const out = await fetchAccepted('tourist', { fetchImpl: impl, maxBytes: 100 });
    expect(out).toEqual({ ok: false, error: 'too-large' });
    expect(reads).toBe(3);
    expect(signal?.aborted).toBe(true);
  });

  it('đọc theo luồng dưới trần cho cùng kết quả, kể cả ký tự bị cắt giữa khối', async () => {
    const bytes = new TextEncoder().encode(
      JSON.stringify({ ...OK_BODY, comment: 'tiếng Việt có dấu' }),
    );
    const cut = bytes.indexOf(0xe1) + 1;
    const parts = [bytes.slice(0, cut), bytes.slice(cut)];
    const impl: FetchLike = async () => ({
      status: 200,
      text: async () => '',
      body: {
        getReader: () => ({
          read: async () => {
            const value = parts.shift();
            return value ? { done: false, value } : { done: true };
          },
        }),
      },
    });
    const out = await fetchAccepted('tourist', { fetchImpl: impl });
    expect(out.ok && [...out.accepted].sort()).toEqual(['1472/E', '4/A', '958/E2']);
  });

  it('không có luồng: trần tính theo byte, không theo số ký tự', async () => {
    const body = JSON.stringify({ status: 'OK', result: [], comment: 'ếếếếếếếếếế' });
    const bytes = new TextEncoder().encode(body).byteLength;
    expect(bytes).toBeGreaterThan(body.length);
    const over = await fetchAccepted('tourist', {
      fetchImpl: fakeFetch(200, body).impl,
      maxBytes: bytes - 1,
    });
    expect(over).toEqual({ ok: false, error: 'too-large' });
    const fit = await fetchAccepted('tourist', {
      fetchImpl: fakeFetch(200, body).impl,
      maxBytes: bytes,
    });
    expect(fit.ok).toBe(true);
  });

  it('không có luồng: thân quá dài vẫn bị từ chối', async () => {
    const out = await fetchAccepted('tourist', {
      fetchImpl: fakeFetch(200, JSON.stringify(OK_BODY)).impl,
      maxBytes: 50,
    });
    expect(out).toEqual({ ok: false, error: 'too-large' });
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
      'too-large',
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

  it('gỡ handle: bỏ dấu do đồng bộ tạo ra, giữ dấu học sinh tự tích', () => {
    const store = newStore();
    const manual = {
      subjectId: 'algo-basics',
      problemId: 'codeforces-816B',
      via: 'manual' as const,
      solvedAt: 100,
    };
    const manualMatched = { ...manual, problemId: 'codeforces-1472E' };
    store.put('solvedProblems', 'algo-basics/codeforces-816B', manual);
    store.put('solvedProblems', 'algo-basics/codeforces-1472E', manualMatched);
    // Handle gõ nhầm: thêm một dấu `codeforces` (958E2), còn 1472E đã có dấu tự tích.
    mergeSolved(store, matchSolved(accepted, SITE), 5_000);
    expect(store.list('solvedProblems')).toHaveLength(3);

    expect(removeSynced(store)).toBe(1);
    expect(store.list('solvedProblems').map((r) => r.data)).toEqual([
      manualMatched,
      manual,
    ]);
    // Gỡ lần nữa không còn gì để gỡ.
    expect(removeSynced(store)).toBe(0);
    expect(describeForget(1)).toMatch(/bỏ 1 dấu lấy từ Codeforces/);
    expect(describeForget(0)).toBe('Đã gỡ handle khỏi máy này.');
  });

  it('gỡ rồi nối lại handle của mình: dấu được đánh lại; việc gỡ lan qua sao lưu', () => {
    const store = newStore();
    mergeSolved(store, matchSolved(accepted, SITE), 5_000);
    const other = new LocalStore({ storage: new MemoryStorage(), clientId: 'c2' });
    importBackup(other, exportBackup(store));
    expect(other.list('solvedProblems')).toHaveLength(2);

    expect(removeSynced(store)).toBe(2);
    expect(store.list('solvedProblems')).toEqual([]);
    importBackup(other, exportBackup(store));
    expect(other.list('solvedProblems')).toEqual([]);

    const again = mergeSolved(store, matchSolved(accepted, SITE), 9_000);
    expect(again.added).toHaveLength(2);
    expect(store.list('solvedProblems')).toHaveLength(2);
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

/* ---------- Một lần đồng bộ ---------- */

describe('một lần đồng bộ', () => {
  const okStatus: StatusParse = {
    ok: true,
    accepted: new Set(['1472/E', '958/E2']),
    submissions: 2,
  };

  function run(over: {
    load?: () => Promise<SiteProblem[]>;
    status?: StatusParse;
    store?: LocalStore;
  }) {
    const log: string[] = [];
    const store = over.store ?? newStore();
    const done = syncSolved({
      handle: 'tourist',
      loadProblems: async () => {
        log.push('load');
        return over.load ? over.load() : SITE;
      },
      fetchStatus: async (h) => {
        log.push(`fetch:${h}`);
        return over.status ?? okStatus;
      },
      store,
      onAccepted: (h) => log.push(`save:${h}`),
      now: () => 5_000,
    });
    return { done, log, store };
  }

  it('nạp bài của trang, tra Codeforces, lưu handle rồi mới ghi kho', async () => {
    const { done, log, store } = run({});
    expect(await done).toEqual({ ok: true, added: 2, matched: 2, total: 3 });
    expect(log).toEqual(['load', 'fetch:tourist', 'save:tourist']);
    expect(store.list('solvedProblems')).toHaveLength(2);
  });

  it('không tải được danh sách bài: không hỏi Codeforces, không lưu handle', async () => {
    const { done, log, store } = run({
      load: async () => {
        throw new Error('mất mạng khi nạp tệp');
      },
    });
    expect(await done).toEqual({ ok: false, reason: 'catalog' });
    expect(log).toEqual(['load']);
    expect(store.list('solvedProblems')).toEqual([]);
    expect(syncFailureMessage('catalog', 'tourist')).toMatch(/danh sách bài luyện/);
  });

  it('Codeforces từ chối: không lưu handle, kho không đổi', async () => {
    const { done, log, store } = run({ status: { ok: false, error: 'not-found' } });
    expect(await done).toEqual({ ok: false, reason: 'not-found' });
    expect(log).toEqual(['load', 'fetch:tourist']);
    expect(store.list('solvedProblems')).toEqual([]);
    expect(syncFailureMessage('not-found', 'tourist')).toContain('"tourist"');
  });

  it('kho không ghi được: báo đúng nguyên nhân, không ném', async () => {
    const storage = new MemoryStorage();
    storage.setItem(
      'mtr.store.solvedProblems',
      JSON.stringify({ schema: 99, records: {} }),
    );
    const store = new LocalStore({ storage, clientId: 'c1' });
    const { done, log } = run({ store });
    expect(await done).toEqual({ ok: false, reason: 'store' });
    expect(log).toEqual(['load', 'fetch:tourist', 'save:tourist']);
    expect(syncFailureMessage('store', 'tourist')).toMatch(/Không ghi được/);
  });

  it('chốt chạy trùng: gọi lần hai khi lần đầu chưa xong bị bỏ qua', async () => {
    const runOnce = createSingleFlight();
    let started = 0;
    let release: () => void = () => undefined;
    const task = () => {
      started += 1;
      return new Promise<void>((resolve) => {
        release = resolve;
      });
    };
    const first = runOnce(task);
    expect(await runOnce(task)).toBe(false);
    expect(started).toBe(1);
    release();
    expect(await first).toBe(true);
    // Xong rồi thì bấm lại được, kể cả khi lần trước ném lỗi.
    await expect(
      runOnce(async () => {
        throw new Error('hỏng');
      }),
    ).rejects.toThrow('hỏng');
    expect(await runOnce(async () => undefined)).toBe(true);
  });
});
