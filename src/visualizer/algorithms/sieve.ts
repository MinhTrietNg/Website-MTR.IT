import type {
  AlgorithmVisualization,
  BoardCell,
  BoardRow,
  CellState,
  StructureItem,
  TraceStep,
} from '../types';
import type { VizInputSpec, VizInputValues } from '../types';
import { EMPTY_GRAPH } from '../types';
import { inputInt } from '../customInput';

const code = `const int MAXN = 100;
bool isPrime[MAXN + 1];
vector<int> primes;

// Trả về số lượng số nguyên tố trong [1, n]
int sieve(int n) {
    for (int i = 0; i <= n; i++) isPrime[i] = true;
    isPrime[0] = isPrime[1] = false;
    for (int p = 2; p * p <= n; p++) {
        if (!isPrime[p]) continue;   // p là hợp số: bỏ qua
        // p nguyên tố: bội nhỏ hơn p*p đã bị gạch bởi ước nhỏ hơn
        for (int j = p * p; j <= n; j += p)
            isPrime[j] = false;
    }
    int cnt = 0;
    for (int i = 2; i <= n; i++) {
        if (isPrime[i]) {
            primes.push_back(i);
            cnt++;
        }
    }
    return cnt;
}`;

/** Bảng 0..69: 7 hàng (hàng chục) x 10 cột (hàng đơn vị). */
const SAMPLE_N = 69;
const COLS = 10;

/** Ô nhập "Dữ liệu của em": sàng tới n. */
const input: VizInputSpec = {
  fields: [
    {
      id: 'n',
      label: 'Sàng tới n',
      kind: 'int',
      default: SAMPLE_N,
      min: 10,
      max: 79,
      rangeWhy: 'vì bảng có 10 cột và tối đa 8 hàng (0 đến 79) để vừa màn hình',
      hint: 'Một số nguyên từ 10 đến 79.',
    },
  ],
};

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

interface Ptr {
  label: string;
  x: number;
}

function buildTrace(data?: VizInputValues): TraceStep[] {
  const N = inputInt(data, 'n', SAMPLE_N);
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };

  const steps: TraceStep[] = [];
  const isPrime: boolean[] = new Array<boolean>(N + 1).fill(false);
  let initialized = false;
  const confirmed = new Set<number>(); // đã chốt là nguyên tố
  const counted = new Set<number>(); // đã đưa vào primes
  const primes: number[] = [];
  let totalCross = 0; // tổng số lần gán isPrime[j] = false

  const snap = (
    line: number | number[],
    description: string,
    marks: Map<number, CellState>,
    ptrs: Ptr[],
    variables: Record<string, string>,
    newPrimes: Set<number> = new Set<number>(),
  ): void => {
    const rows: BoardRow[] = [];
    for (let r = 0; r * COLS <= N; r++) {
      const cells: BoardCell[] = [];
      for (let c = 0; c < COLS; c++) {
        const x = r * COLS + c;
        let st: CellState = 'default';
        if (initialized && !isPrime[x]) st = 'muted';
        else if (counted.has(x)) st = 'selected';
        else if (confirmed.has(x)) st = 'sorted';
        const m = marks.get(x);
        if (m) st = m;
        cells.push({ value: String(x), state: st });
      }
      const pointers = ptrs
        .filter((p) => Math.floor(p.x / COLS) === r)
        .map((p) => ({ index: p.x % COLS, label: p.label }));
      const row: BoardRow = { label: String(r * COLS), cells };
      if (pointers.length > 0) row.pointers = pointers;
      rows.push(row);
    }
    const items: StructureItem[] = primes.map((v, k) => ({
      label: String(v),
      state: newPrimes.has(v) ? ('new' as const) : ('default' as const),
      value: `#${k + 1}`,
    }));
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures: [{ kind: 'list', title: 'vector<int> primes', items }],
      variables: { n: String(N), ...variables },
      board: {
        rows,
        colLabels: Array.from({ length: COLS }, (_, k) => String(k)),
        caption:
          // Ví dụ phải là một ô có thật trong bảng: n nhỏ hơn 37 thì lấy chính ô n.
          `Số trong ô bằng nhãn hàng cộng nhãn cột (${
            N >= 37
              ? 'hàng 30, cột 7 là ô 37'
              : `hàng ${Math.floor(N / COLS) * COLS}, cột ${N % COLS} là ô ${N}`
          }). ` +
          'Ô mờ là số đã bị gạch.',
      },
    });
  };

  const none = new Map<number, CellState>();
  const smallestFactor = (x: number): number => {
    for (let d = 2; d * d <= x; d++) if (x % d === 0) return d;
    return x;
  };

  // Khởi tạo
  snap(
    L('isPrime[i] = true'),
    `Ban đầu coi mọi số từ 0 đến ${N} đều có thể là số nguyên tố. ` +
      'Sàng sẽ lần lượt gạch đi các hợp số.',
    none,
    [],
    {},
  );
  for (let x = 2; x <= N; x++) isPrime[x] = true;
  initialized = true;
  snap(
    L('isPrime[0] = isPrime[1] = false'),
    '0 và 1 không phải số nguyên tố theo định nghĩa (số nguyên tố phải ' +
      'lớn hơn 1 và có đúng hai ước), nên gạch ngay.',
    new Map<number, CellState>([
      [0, 'swap'],
      [1, 'swap'],
    ]),
    [],
    {},
  );

  let askedComposite = false;
  let p = 2;
  for (; p * p <= N; p++) {
    const vars = { p: String(p), 'p*p': String(p * p) };
    if (!isPrime[p]) {
      const f = smallestFactor(p);
      snap(
        L('if (!isPrime[p]) continue'),
        `p = ${p}: số ${p} đã bị gạch vì là bội của ${f}, nên ${p} là hợp số. ` +
          `Mọi bội của ${p} cũng là bội của ${f} và đã bị gạch rồi, nên bỏ qua.`,
        new Map<number, CellState>([[p, 'compare']]),
        [{ label: 'p', x: p }],
        vars,
      );
      // Điểm dừng: hợp số p đầu tiên (nhiễu: vẫn gạch bội của p).
      if (!askedComposite) {
        askedComposite = true;
        askNext(
          steps[steps.length - 1],
          `Bước kế xét \`p = ${p}\`. Lệnh \`if (!isPrime[p]) continue;\` dẫn tới điều gì?`,
          `Bỏ qua: ${p} đã bị gạch`,
          [`Gạch các bội của ${p} từ ${p * p}`, `Gạch các bội của ${p} từ ${2 * p}`],
          1,
          `${p} là bội của ${f} nên đã bị gạch; mọi bội của ${p} cũng là bội của ` +
            `${f} nên không cần gạch lại.`,
        );
      }
      continue;
    }
    confirmed.add(p);
    snap(
      L('if (!isPrime[p]) continue'),
      `p = ${p}, p × p = ${p * p} ≤ ${N}. Số ${p} chưa bị gạch, tức không số ` +
        `nguyên tố nào nhỏ hơn chia hết nó, nên ${p} là số nguyên tố. ` +
        `Tiếp theo gạch các bội của ${p}.`,
      new Map<number, CellState>([[p, 'active']]),
      [{ label: 'p', x: p }],
      vars,
    );

    // Gom các bội: p*p riêng, phần còn lại theo từng hàng của bảng
    const mult: number[] = [];
    for (let j = p * p; j <= N; j += p) mult.push(j);
    const groups: number[][] = [[mult[0]]];
    for (const j of mult.slice(1)) {
      const last = groups[groups.length - 1];
      const sameRow =
        groups.length > 1 &&
        Math.floor(last[0] / COLS) === Math.floor(j / COLS);
      if (sameRow) last.push(j);
      else groups.push([j]);
    }

    groups.forEach((g, gi) => {
      const already = g.filter((j) => !isPrime[j]);
      const fresh = g.filter((j) => isPrime[j]);
      for (const j of g) isPrime[j] = false;
      totalCross += g.length;
      const marks = new Map<number, CellState>([[p, 'active']]);
      for (const j of fresh) marks.set(j, 'swap');
      for (const j of already) marks.set(j, 'compare');
      const jLast = g[g.length - 1];
      let desc: string;
      if (gi === 0) {
        const smaller: number[] = [];
        for (let k = 2; k < p; k++) smaller.push(p * k);
        desc =
          smaller.length === 0
            ? `j bắt đầu từ p × p = ${p * p}, là bội nhỏ nhất của ${p} khác chính ` +
              `nó. Gạch ${p * p}.`
            : `j bắt đầu từ p × p = ${p * p} chứ không phải ${2 * p}, vì các bội nhỏ ` +
              `hơn (${smaller.join(', ')}) có ước nhỏ hơn ${p} nên đã bị gạch ` +
              `từ trước. Gạch ${p * p}.`;
      } else {
        const row = Math.floor(jLast / COLS) * COLS;
        desc = `j += ${p}, gạch các bội của ${p} trong hàng ${row}`;
        desc += fresh.length > 0 ? `: ${fresh.join(', ')}.` : '.';
        desc +=
          already.length > 0
            ? ` ${already.length > 1 ? 'Các số' : 'Số'} ${already.join(', ')} đã bị ` +
              `gạch trước đó vì có ước nguyên tố nhỏ hơn ${p}, gạch lại không ` +
              'đổi gì.'
            : '';
      }
      snap(
        gi === 0
          ? [L('for (int j = p * p'), L('isPrime[j] = false')]
          : L('isPrime[j] = false'),
        desc,
        marks,
        [
          { label: 'p', x: p },
          { label: 'j', x: jLast },
        ],
        { ...vars, j: String(jLast) },
      );
      // Điểm dừng: ô gạch đầu tiên của số nguyên tố thứ hai (nhiễu: 2p, p).
      if (gi === 0 && confirmed.size === 2) {
        askNext(
          steps[steps.length - 1],
          `\`p = ${p}\` là số nguyên tố. Vòng \`j\` gạch ô nào đầu tiên?`,
          String(p * p),
          [String(2 * p), String(p), String(p * p + p)],
          2,
          `j bắt đầu từ p * p = ${p * p}. Các bội nhỏ hơn như ${2 * p} có ước nhỏ ` +
            `hơn ${p} nên đã bị gạch từ trước.`,
        );
      }
    });
  }

  // Kết thúc vòng p
  for (let x = 2; x <= N; x++) if (isPrime[x]) confirmed.add(x);
  snap(
    L('for (int p = 2; p * p <= n; p++)'),
    `p = ${p}, p × p = ${p * p} > ${N} nên dừng. Mọi hợp số ≤ ${N} có một ` +
      `ước nguyên tố ≤ √${N} ≈ ${Math.sqrt(N).toFixed(1).replace('.', ',')} nên đã bị gạch. ` +
      'Các số chưa bị gạch đều là số nguyên tố.',
    none,
    [],
    { p: String(p), 'p*p': String(p * p) },
  );
  askNext(
    steps[steps.length - 1],
    `Sau \`p++\`, \`p = ${p}\`. Vòng \`for p\` làm gì?`,
    `Dừng: ${p} × ${p} = ${p * p} > ${N}`,
    [`Chạy tiếp vì ${p} ≤ ${N}`, `Chạy tiếp tới p = ${N}`],
    0,
    `Điều kiện là p * p <= n chứ không phải p <= n. Hợp số nào ≤ ${N} cũng có ` +
      `ước nguyên tố ≤ √${N}, nên đã bị gạch rồi.`,
  );

  // Đếm
  let cnt = 0;
  snap(L('int cnt = 0'), 'Duyệt lại bảng để đếm và lưu các số nguyên tố.', none, [], {
    cnt: '0',
  });
  for (let r = 0; r * COLS <= N; r++) {
    const lo = Math.max(2, r * COLS);
    const hi = Math.min(N, r * COLS + COLS - 1);
    const found: number[] = [];
    for (let i = lo; i <= hi; i++) {
      if (isPrime[i]) {
        primes.push(i);
        counted.add(i);
        found.push(i);
        cnt++;
      }
    }
    const marks = new Map<number, CellState>();
    for (const x of found) marks.set(x, 'swap');
    snap(
      [L('if (isPrime[i])'), L('primes.push_back(i)'), L('cnt++')],
      found.length > 0
        ? `i chạy từ ${lo} đến ${hi}: các số chưa bị gạch là ${found.join(', ')}, ` +
          `được thêm vào primes. Giờ cnt = ${cnt}.`
        : `i chạy từ ${lo} đến ${hi}: không có số nào chưa bị gạch, cnt giữ nguyên ${cnt}.`,
      marks,
      [{ label: 'i', x: hi }],
      { i: String(hi), cnt: String(cnt) },
      new Set<number>(found),
    );
    // Điểm dừng: hàng thứ hai của bảng (nhiễu: quên cộng dồn, đếm lệch).
    if (r === 1) {
      const prev = cnt - found.length;
      askNext(
        steps[steps.length - 1],
        `Bước kế duyệt hàng ${r * COLS} (i từ ${lo} đến ${hi}), đang có ` +
          `\`cnt = ${prev}\`. Sau hàng này \`cnt\` bằng mấy?`,
        String(cnt),
        [String(prev), String(found.length), String(cnt + 1)],
        3,
        `Hàng này có ${found.length} số chưa bị gạch (${found.join(', ')}), ` +
          `cộng dồn vào cnt = ${prev} trước đó.`,
      );
    }
  }

  const composites = N + 1 - 2 - cnt;
  snap(
    L('return cnt'),
    `Kết quả: có ${cnt} số nguyên tố trong [1, ${N}]. Sàng đã gán ` +
      `isPrime[j] = false tổng cộng ${totalCross} lần cho ${composites} hợp ` +
      'số. Mỗi hợp số chỉ bị gạch bởi các ước nguyên tố của nó, nên tổng ' +
      'số phép tính cỡ n log log n.',
    none,
    [],
    { cnt: String(cnt) },
  );
  return steps;
}

const sieve: AlgorithmVisualization = {
  id: 'sieve',
  title: 'Sàng Eratosthenes',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  input,
  buildTrace,
};

export default sieve;
