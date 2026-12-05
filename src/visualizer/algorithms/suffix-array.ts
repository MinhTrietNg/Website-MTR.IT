import type {
  AlgorithmVisualization,
  BoardCell,
  BoardRow,
  CellState,
  TraceStep,
  VizInputSpec,
  VizInputValues,
} from '../types';
import { EMPTY_GRAPH } from '../types';
import { TEXT_ALPHABET, inputText } from '../customInput';

const code = `vector<int> buildSA(string s) {
    s.push_back(char(0)); // ký tự canh: nhỏ nhất, xuất hiện một lần
    int n = s.size(), K = max(256, n);
    vector<int> p(n), c(n), pn(n), cn(n), cnt(K, 0);
    for (int i = 0; i < n; i++) cnt[(unsigned char)s[i]]++;
    for (int i = 1; i < K; i++) cnt[i] += cnt[i - 1];
    for (int i = n - 1; i >= 0; i--) p[--cnt[(unsigned char)s[i]]] = i;
    int cls = 1; c[p[0]] = 0;
    for (int i = 1; i < n; i++) {
        if (s[p[i]] != s[p[i - 1]]) cls++;
        c[p[i]] = cls - 1;
    }
    for (int k = 1; k < n; k <<= 1) {
        // lùi k: p[i] - k đã được sắp theo nửa sau
        for (int i = 0; i < n; i++) pn[i] = (p[i] - k + n) % n;
        fill(cnt.begin(), cnt.begin() + cls, 0);
        for (int i = 0; i < n; i++) cnt[c[pn[i]]]++;
        for (int i = 1; i < cls; i++) cnt[i] += cnt[i - 1];
        for (int i = n - 1; i >= 0; i--) p[--cnt[c[pn[i]]]] = pn[i];
        cls = 1;
        cn[p[0]] = 0;
        for (int i = 1; i < n; i++) {
            pair<int, int> cur = {c[p[i]], c[(p[i] + k) % n]};
            pair<int, int> pre = {c[p[i - 1]], c[(p[i - 1] + k) % n]};
            if (cur != pre) cls++;
            cn[p[i]] = cls - 1;
        }
        c.swap(cn);
    }
    p.erase(p.begin()); // bỏ hậu tố chỉ gồm ký tự canh
    return p;
}

// lcp[i] = LCP của hậu tố sa[i] và sa[i+1] (Kasai)
vector<int> buildLCP(const string& s, const vector<int>& sa) {
    int n = s.size(), k = 0;
    vector<int> rk(n), lcp(max(n - 1, 0));
    for (int i = 0; i < n; i++) rk[sa[i]] = i;
    for (int i = 0; i < n; i++) {
        if (rk[i] == n - 1) { k = 0; continue; }
        int j = sa[rk[i] + 1];
        while (i + k < n && j + k < n && s[i + k] == s[j + k]) k++;
        lcp[rk[i]] = k;
        if (k > 0) k--; // bước sau LCP giảm tối đa 1
    }
    return lcp;
}`;

const SAMPLE = 'banana';

/** Ô nhập "Dữ liệu của em": xâu đem dựng mảng hậu tố và LCP. */
const input: VizInputSpec = {
  fields: [
    {
      id: 's',
      label: 'Xâu s',
      kind: 'text',
      default: SAMPLE,
      minLength: 2,
      maxLength: 8,
      lengthWhy:
        'vì cần ít nhất 2 hậu tố để so sánh, còn nhiều hơn 8 ký tự thì bảng không vừa màn hình',
      alphabet: {
        ...TEXT_ALPHABET.lower,
        why: 'vì ký tự canh ∅ phải nhỏ hơn mọi ký tự của xâu',
      },
      fold: 'lower',
      hint: '2 đến 8 chữ cái thường không dấu, viết liền. Ví dụ: mississi',
    },
  ],
};

/** Cách đọc số lượng nhỏ trong lời dẫn: 3 → "ba". */
const COUNT_WORD = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám'];

/** Ký tự hiển thị: ký tự canh mã 0 hiện là "∅". */
const show = (ch: string): string => (ch === '\0' ? '∅' : ch);

/** Cắt xâu cho vừa ô (tối đa 4 ký tự). */
const fit = (t: string): string => (t.length <= 4 ? t : `${t.slice(0, 3)}…`);

/**
 * Gắn câu hỏi đoán bước kế vào `step`: lọc lựa chọn trùng, chèn đáp án đúng
 * ở vị trí `slot` (lấy dư). Bỏ qua nếu không còn đủ hai lựa chọn.
 */
function askNext(
  step: TraceStep,
  prompt: string,
  correct: string,
  wrong: string[],
  slot: number,
  explain: string,
): void {
  const choices = [...new Set(wrong)].filter((w) => w !== correct).slice(0, 3);
  if (choices.length === 0) return;
  choices.splice(slot % (choices.length + 1), 0, correct);
  step.predict = { prompt, choices, answer: choices.indexOf(correct), explain };
}

/** Đánh dấu riêng cho một bước của phần dựng mảng hậu tố. */
interface SaMarks {
  /** Hàng thứ tự đang là pn thay vì p. */
  showPn?: boolean;
  /** Có hiện hàng cặp (c[i], c[i+k]) hay không. */
  showPair?: boolean;
  /** Thứ hạng đang xét và thứ hạng liền trước. */
  r?: number;
  /** Hàng thứ tự vừa được sắp lại (tô cả hàng). */
  sortedAll?: boolean;
  /** Lớp vừa chốt toàn bộ. */
  classDone?: boolean;
}

function buildTrace(data?: VizInputValues): TraceStep[] {
  const WORD = inputText(data, 's', SAMPLE);
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    if (lines.findIndex((l, t) => t > k && l.includes(needle)) >= 0) {
      throw new Error(`trùng: ${needle}`);
    }
    return k + 1;
  };

  const s = `${WORD}\0`;
  const n = s.length;
  const steps: TraceStep[] = [];
  let p: number[] = [];
  let c: number[] = [];
  /** Lớp mới đang tính; -1 là chưa có. */
  let cn: number[] = new Array<number>(n).fill(-1);
  let pn: number[] = [];
  let k = 0;
  let cls = 0;
  let askedSame = false;

  /** Đoạn độ dài len bắt đầu ở i, dừng sau ký tự canh. */
  const piece = (i: number, len: number): string => {
    let t = '';
    for (let d = 0; d < len; d++) {
      const ch = s[(i + d) % n];
      t += show(ch);
      if (ch === '\0') break;
    }
    return t;
  };

  const snapSa = (line: number | number[], description: string, m: SaMarks): void => {
    const r = m.r;
    const cur = r !== undefined ? p[r] : -1;
    const pre = r !== undefined && r > 0 ? p[r - 1] : -1;
    const posState = (i: number): CellState => {
      if (i === cur) return 'active';
      if (i === pre) return 'compare';
      return 'default';
    };
    const sCells: BoardCell[] = [...s].map((ch, i) => ({
      value: show(ch),
      state: posState(i),
    }));
    const cCells: BoardCell[] = c.map((v, i) => ({
      value: String(v),
      state: m.classDone ? 'swap' : posState(i),
    }));
    const pairCells: BoardCell[] = [...s].map((_, i) => ({
      value: m.showPair && c.length > 0 ? `${c[i]},${c[(i + k) % n]}` : '',
      state: m.showPair ? posState(i) : 'default',
    }));
    const order = m.showPn ? pn : p;
    const orderCells: BoardCell[] = order.map((v, t) => {
      let st: CellState = m.sortedAll ? 'swap' : 'default';
      if (t === r) st = 'active';
      else if (r !== undefined && t === r - 1) st = 'compare';
      return { value: String(v), state: st };
    });
    const len = k === 0 ? 1 : 2 * k;
    const pieceCells: BoardCell[] = order.map((v, t) => ({
      value: fit(m.showPn ? piece((v + k) % n, k) : piece(v, len)),
      state:
        t === r ? 'active' : r !== undefined && t === r - 1 ? 'compare' : 'default',
    }));
    const cnCells: BoardCell[] = cn.map((v, i) => ({
      value: v < 0 ? '' : String(v),
      state: i === cur ? 'swap' : v < 0 ? 'default' : 'sorted',
    }));
    const rows: BoardRow[] = [
      { label: 's', cells: sCells },
      { label: 'c', cells: cCells },
      { label: 'cặp', cells: pairCells },
      {
        label: m.showPn ? 'pn (hạng)' : 'p (hạng)',
        cells: orderCells,
        pointers: r !== undefined ? [{ index: r, label: 'i' }] : [],
      },
      { label: m.showPn ? 'nửa sau' : 'đoạn', cells: pieceCells },
      { label: 'c mới', cells: cnCells },
    ];
    const variables: Record<string, string> = { n: String(n) };
    if (k > 0) variables.k = String(k);
    variables.cls = String(cls);
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures: [],
      variables,
      board: {
        rows,
        colLabels: [...s].map((_, i) => String(i)),
        caption:
          'Hàng s, c, cặp, c mới đánh theo vị trí i. Hàng p và đoạn đánh theo thứ hạng: cột r là đoạn đứng thứ r khi sắp',
      },
    });
  };

  snapSa(
    L('s.push_back(char(0))'),
    `Xâu "${WORD}" thêm ký tự canh mã 0 (hiện là ∅) nên n = ${n}. ` +
      '∅ nhỏ hơn mọi chữ cái và chỉ có một lần, nên hậu tố ngắn hơn luôn đứng trước khi phần đầu trùng nhau.',
    {},
  );

  // Vòng đầu: sắp theo một ký tự bằng đếm phân phối.
  const idx = [...Array(n).keys()];
  p = idx.slice().sort((a, b) => s.charCodeAt(a) - s.charCodeAt(b) || a - b);
  // Ví dụ minh hoạ: chữ xuất hiện nhiều nhất (bằng nhau thì lấy chữ nhỏ hơn).
  const letters = [...new Set(WORD)].sort();
  const where = (ch: string): number[] => idx.filter((i) => s[i] === ch);
  const common = letters.reduce((best, ch) =>
    where(ch).length > where(best).length ? ch : best,
  );
  snapSa(
    L('p[--cnt[(unsigned char)s[i]]] = i'),
    `Đếm phân phối theo ký tự: p = [${p.join(', ')}]. ` +
      (where(common).length > 1
        ? `Các vị trí cùng chữ đứng liền nhau, ví dụ ${COUNT_WORD[where(common).length]} chữ ` +
          `${common} ở vị trí ${where(common).join(', ')}.`
        : 'Xâu này không có chữ nào lặp lại nên mỗi chữ đứng một mình.'),
    { sortedAll: true },
  );
  c = new Array<number>(n).fill(0);
  cls = 1;
  for (let i = 1; i < n; i++) {
    if (s[p[i]] !== s[p[i - 1]]) cls++;
    c[p[i]] = cls - 1;
  }
  snapSa(
    [L('if (s[p[i]] != s[p[i - 1]]) cls++;'), L('c[p[i]] = cls - 1;')],
    `Gán lớp theo ký tự: ${['∅', ...letters].map((ch, t) => `${ch} → ${t}`).join(', ')}, ` +
      `có cls = ${cls} lớp. ` +
      'Cùng ký tự thì cùng lớp, ký tự nhỏ hơn thì lớp nhỏ hơn.',
    { classDone: true },
  );
  // Điểm dừng: số lớp ban đầu (nhiễu: quên ký tự canh, đếm vị trí thay vì ký tự).
  {
    const st = steps[steps.length - 1];
    askNext(
      st,
      `p đã sắp ${n} vị trí theo ký tự. Vòng for tăng \`cls\` mỗi khi ` +
        '`s[p[i]] != s[p[i - 1]]`. Xong vòng, `cls` bằng mấy?',
      String(cls),
      [String(new Set(WORD).size), String(n), String(WORD.length)],
      3,
      `cls đếm số ký tự khác nhau trong xâu đã thêm ∅: ${[...new Set(s)].map(show).join(', ')}, ` +
        `tức ${cls} lớp. Ký tự canh ∅ cũng là một lớp riêng.`,
    );
  }

  for (k = 1; k < n; k <<= 1) {
    snapSa(
      L('for (int k = 1; k < n; k <<= 1)'),
      `k = ${k}: đoạn độ dài ${2 * k} ở vị trí i gồm nửa đầu lớp c[i] và nửa sau lớp c[i+${k}]. ` +
        `So hai đoạn chỉ cần so cặp (c[i], c[i+${k}]), không phải so ${2 * k} ký tự.`,
      { showPair: true },
    );
    pn = p.map((v) => (v - k + n) % n);
    snapSa(
      L('pn[i] = (p[i] - k + n) % n'),
      `pn[i] = p[i] − ${k}: p đã sắp các đoạn độ dài ${k}, nên đoạn độ dài ${2 * k} bắt đầu ở p[i] − ${k} ` +
        `có nửa sau là p[i]. Vậy pn = [${pn.join(', ')}] đã sắp theo nửa sau.`,
      { showPn: true, showPair: true },
    );
    // Điểm dừng: vòng nhân đôi đầu tiên, ở hạng cần vòng quanh (nhiễu: quên + n, cộng k).
    const wrapAt = p.findIndex((v) => v < k);
    if (k === 1 && wrapAt >= 0) {
      const v = p[wrapAt];
      askNext(
        steps[steps.length - 1],
        `\`k = ${k}\`, \`n = ${n}\`. Lệnh \`pn[i] = (p[i] - k + n) % n\` chạy cho mọi i. ` +
          `Ở hạng i = ${wrapAt} có \`p[i] = ${v}\`; \`pn[i]\` bằng mấy?`,
        String(pn[wrapAt]),
        [String(v - k), String((v + k) % n), String(v)],
        1,
        `${v} - ${k} + ${n} = ${v - k + n}, chia ${n} dư ${pn[wrapAt]}. Cộng n trước khi ` +
          'lấy dư để không ra số âm: vị trí đi vòng về cuối xâu.',
      );
    }
    const cntSorted = pn.slice();
    // Sắp ổn định theo nửa đầu (giữ thứ tự nửa sau khi nửa đầu bằng nhau).
    const np: number[] = [];
    for (let cl = 0; cl < cls; cl++) {
      for (const v of cntSorted) if (c[v] === cl) np.push(v);
    }
    p = np;
    snapSa(
      L('p[--cnt[c[pn[i]]]] = pn[i]'),
      `Đếm phân phối ổn định theo nửa đầu c[pn[i]]: p = [${p.join(', ')}]. ` +
        'Nửa đầu bằng nhau thì giữ thứ tự cũ, mà thứ tự cũ đúng theo nửa sau, nên p sắp đúng theo cả cặp.',
      { showPair: true, sortedAll: true },
    );
    const wasDistinct = cls === n;
    cn = new Array<number>(n).fill(-1);
    cls = 1;
    cn[p[0]] = 0;
    if (wasDistinct) {
      for (let r = 1; r < n; r++) cn[p[r]] = r;
      cls = n;
      snapSa(
        [L('if (cur != pre) cls++;'), L('cn[p[i]] = cls - 1;')],
        `Nửa đầu c[i] đã khác nhau từng đôi nên mọi cặp khác nhau: ` +
          `lớp mới đúng bằng thứ hạng, c mới[p[i]] = i.`,
        { showPair: true },
      );
    }
    for (let r = 1; r < n && !wasDistinct; r++) {
      const curPair = [c[p[r]], c[(p[r] + k) % n]];
      const prePair = [c[p[r - 1]], c[(p[r - 1] + k) % n]];
      const diff = curPair[0] !== prePair[0] || curPair[1] !== prePair[1];
      const clsBefore = cls;
      if (diff) cls++;
      cn[p[r]] = cls - 1;
      const a = `(${curPair.join(', ')})`;
      const b = `(${prePair.join(', ')})`;
      snapSa(
        [L('if (cur != pre) cls++;'), L('cn[p[i]] = cls - 1;')],
        diff
          ? `i = ${r}: đoạn "${piece(p[r], 2 * k)}" có cặp ${a} ≠ ${b} của "${piece(p[r - 1], 2 * k)}", ` +
              `nên sang lớp mới: c mới[${p[r]}] = ${cls - 1}.`
          : `i = ${r}: cặp ${a} = ${b}: hai đoạn "${piece(p[r], 2 * k)}" bằng nhau nên chung lớp ${cls - 1}.`,
        { showPair: true, r },
      );
      // Điểm dừng: lần đầu hai cặp bằng nhau (nhiễu: luôn tăng cls, lấy lớp = hạng, giữ lớp cũ).
      const prev = steps[steps.length - 2];
      if (!askedSame && !diff && !prev.predict) {
        askedSame = true;
        askNext(
          steps[steps.length - 1],
          `\`k = ${k}\`, xét hạng \`i = ${r}\`, đang có \`cls = ${clsBefore}\`. So cặp ` +
            '(c[p[i]], c[p[i]+k]) với cặp của hạng i - 1. `cn[p[i]]` bằng mấy?',
          String(cls - 1),
          [String(clsBefore), String(r), String(c[p[r]])],
          2,
          `Hai cặp đều là ${a} nên hai đoạn bằng nhau: cls không tăng và ` +
            `cn[${p[r]}] = cls - 1 = ${cls - 1}, chung lớp với hạng trước.`,
        );
      }
    }
    c = cn.slice();
    const allDiff = cls === n;
    snapSa(
      L('c.swap(cn)'),
      `Thay c bằng lớp mới: có ${cls} lớp cho ${n} vị trí. ` +
        (!allDiff
          ? `Còn đoạn trùng nhau nên nhân đôi tiếp, k = ${2 * k}.`
          : 2 * k < n
            ? `Mọi lớp đã khác nhau nên p đã là thứ tự các hậu tố. Code vẫn chạy vòng k = ${2 * k} ` +
              `vì ${2 * k} < n, vòng đó không đổi thứ tự.`
            : `Mọi lớp khác nhau và k = ${2 * k} ≥ n nên dừng: p là thứ tự các hậu tố.`),
      { classDone: true },
    );
    cn = new Array<number>(n).fill(-1);
  }
  k = n;

  // Kiểm tra thứ tự bằng cách sắp trực tiếp các hậu tố.
  const sa = p.slice(1);
  const brute = [...Array(WORD.length).keys()].sort((a, b) =>
    WORD.slice(a) < WORD.slice(b) ? -1 : 1,
  );
  if (sa.join(',') !== brute.join(',')) throw new Error('sai mảng hậu tố');

  // Kasai.
  const m = WORD.length;
  const rk = new Array<number>(m).fill(0);
  sa.forEach((v, r) => {
    rk[v] = r;
  });
  const lcp: (number | null)[] = new Array<number | null>(m - 1).fill(null);

  const snapLcp = (
    line: number | number[],
    description: string,
    cur: number,
    other: number,
    h: number,
    wrote: number,
  ): void => {
    const sCells: BoardCell[] = [...WORD].map((ch, i) => {
      let st: CellState = 'default';
      if (cur >= 0 && i >= cur && i < cur + h) st = 'window';
      if (other >= 0 && i >= other && i < other + h) st = 'window';
      if (i === cur) st = 'active';
      if (i === other) st = 'compare';
      return { value: ch, state: st };
    });
    const saCells: BoardCell[] = sa.map((v) => ({
      value: String(v),
      state: v === cur ? 'active' : v === other ? 'compare' : 'sorted',
    }));
    const rkCells: BoardCell[] = rk.map((v, i) => ({
      value: String(v),
      state: i === cur ? 'active' : 'default',
    }));
    const sufCells: BoardCell[] = sa.map((v) => ({
      value: fit(WORD.slice(v)),
      state: v === cur ? 'active' : v === other ? 'compare' : 'default',
    }));
    const lcpCells: BoardCell[] = sa.map((_, r) => {
      const v = r < m - 1 ? lcp[r] : null;
      return {
        value: v === null ? '' : String(v),
        state: r === wrote ? 'swap' : v === null ? 'default' : 'sorted',
      };
    });
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures: [],
      variables: cur >= 0 ? { i: String(cur), k: String(h) } : {},
      board: {
        rows: [
          { label: 's', cells: sCells },
          { label: 'rk', cells: rkCells },
          { label: 'sa', cells: saCells },
          { label: 'hậu tố', cells: sufCells },
          { label: 'lcp', cells: lcpCells },
        ],
        colLabels: [...WORD].map((_, i) => String(i)),
        caption:
          'Hàng s và rk đánh theo vị trí i. Hàng sa, hậu tố, lcp đánh theo thứ hạng r; lcp[r] so hậu tố sa[r] với sa[r+1]',
      },
    });
  };

  snapLcp(
    [L('p.erase(p.begin())'), L('rk[sa[i]] = i')],
    `Bỏ hậu tố "∅" ở đầu p: sa = [${sa.join(', ')}]. rk là nghịch đảo của sa: ` +
      `rk[i] cho biết hậu tố i đứng thứ mấy, ví dụ rk[0] = ${rk[0]} vì "${WORD}" đứng thứ ${rk[0]}.`,
    -1,
    -1,
    0,
    -1,
  );

  let h = 0;
  // LCP của bước so trước đó (trước khi giảm k), để hỏi về k được giữ lại.
  let lastH = 0;
  let askedJ = false;
  let askedKeepK = false;
  for (let i = 0; i < m; i++) {
    if (rk[i] === m - 1) {
      h = 0;
      snapLcp(
        L('if (rk[i] == n - 1)'),
        `i = ${i}: hậu tố "${WORD.slice(i)}" đứng cuối sa nên không có hậu tố đứng sau để so. Đặt k = 0.`,
        i,
        -1,
        0,
        -1,
      );
      continue;
    }
    const j = sa[rk[i] + 1];
    const start = h;
    const prevH = lastH;
    while (i + h < m && j + h < m && WORD[i + h] === WORD[j + h]) h++;
    lcp[rk[i]] = h;
    lastH = h;
    const kept =
      start > 0
        ? `Bắt đầu từ k = ${start} (giữ lại từ bước trước), không so lại ${start} ký tự đầu. `
        : 'Bắt đầu so từ k = 0. ';
    snapLcp(
      [L('int j = sa[rk[i] + 1]'), L('lcp[rk[i]] = k')],
      `i = ${i}: hậu tố "${WORD.slice(i)}" đứng sau là "${WORD.slice(j)}" (j = ${j}). ${kept}` +
        `Khớp ${h} ký tự nên lcp[${rk[i]}] = ${h}.`,
      i,
      j,
      h,
      rk[i],
    );
    const st = steps[steps.length - 1];
    const free = !steps[steps.length - 2].predict;
    if (!askedJ && free) {
      // Điểm dừng: lần so đầu tiên của Kasai (nhiễu: lấy i + 1, nhầm sa với rk).
      askedJ = true;
      askNext(
        st,
        `Kasai, \`i = ${i}\`: \`j = sa[rk[i] + 1]\` là hậu tố đứng ngay sau hậu tố ` +
          `${i} trong sa. Nhìn hàng rk và sa, \`j\` bằng mấy?`,
        String(j),
        [String(i + 1), ...(i + 1 < m ? [String(sa[i + 1])] : []), String(rk[i] + 1)],
        0,
        `rk[${i}] = ${rk[i]}: hậu tố ${i} đứng hạng ${rk[i]}. Hậu tố đứng sau nó ` +
          `ở hạng ${rk[i] + 1}, tức j = sa[${rk[i] + 1}] = ${j}.`,
      );
    } else if (!askedKeepK && start > 0 && free) {
      // Điểm dừng: lần đầu Kasai giữ lại k (nhiễu: so lại từ 0, giữ nguyên k cũ).
      askedKeepK = true;
      askNext(
        st,
        `Bước trước khớp được ${prevH} ký tự. Sang \`i = ${i}\`, vòng \`while\` ` +
          'bắt đầu so từ `k` bằng mấy?',
        String(start),
        ['0', String(prevH), String(prevH + 1)],
        3,
        `Sau bước trước, lệnh if (k > 0) k-- giảm k từ ${prevH} còn ${start}. ` +
          'Bỏ ký tự đầu của hậu tố thì phần chung giảm tối đa 1 ký tự.',
      );
    }
    if (h > 0) h--;
  }

  // Đối chiếu LCP với cách so trực tiếp.
  for (let r = 0; r + 1 < m; r++) {
    const x = WORD.slice(sa[r]);
    const y = WORD.slice(sa[r + 1]);
    let t = 0;
    while (t < x.length && t < y.length && x[t] === y[t]) t++;
    if (lcp[r] !== t) throw new Error('sai lcp');
  }
  const sum = lcp.reduce<number>((acc, v) => acc + (v ?? 0), 0);
  const total = (m * (m + 1)) / 2;
  snapLcp(
    L('return lcp'),
    `Xong: sa = [${sa.join(', ')}], lcp = [${lcp.join(', ')}]. Số xâu con phân biệt là ` +
      `${m}·${m + 1}/2 − (${lcp.join(' + ')}) = ${total} − ${sum} = ${total - sum}.`,
    -1,
    -1,
    0,
    -1,
  );
  return steps;
}

const suffixArray: AlgorithmVisualization = {
  id: 'suffix-array',
  title: 'Mảng hậu tố bằng nhân đôi và LCP (Kasai)',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  input,
  buildTrace,
};

export default suffixArray;
