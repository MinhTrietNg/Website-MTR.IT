import { inputList, inputWords, TEXT_ALPHABET } from '../customInput';
import { layoutNodes } from '../algorithms-shared/layout';
import type {
  AlgorithmVisualization,
  EdgeState,
  NodeState,
  StructureView,
  TraceStep,
  VizEdge,
  VizGraph,
  VizInputSpec,
  VizInputValues,
  VizNode,
} from '../types';

const code = [
  'int nxt[MAXN][26], cnt[MAXN], ed[MAXN], sz = 1;  // nút 0 là gốc',
  'void insert(const string& s) {',
  '    int u = 0;',
  '    for (char ch : s) {',
  "        int c = ch - 'a';",
  '        if (!nxt[u][c]) nxt[u][c] = sz++;  // tạo nút mới',
  '        u = nxt[u][c]; cnt[u]++;',
  '    }',
  '    ed[u]++;  // một từ kết thúc tại u',
  '}',
  'int countPrefix(const string& p) {',
  '    int u = 0;',
  '    for (char ch : p)',
  "        if (!(u = nxt[u][ch - 'a'])) return 0;  // hết nhánh",
  '    return cnt[u];',
  '}',
  'const int B = 3; int bt[MAXN][2], bsz = 1;  // trie nhị phân B bit',
  'void insertBit(int x) {',
  '    int u = 0;',
  '    for (int k = B - 1; k >= 0; k--) {',
  '        int b = x >> k & 1;',
  '        if (!bt[u][b]) bt[u][b] = bsz++;',
  '        u = bt[u][b];',
  '    }',
  '}',
  'int maxXor(int x) {  // max (x xor y) với y đã chèn',
  '    int u = 0, res = 0;',
  '    for (int k = B - 1; k >= 0; k--) {',
  '        int b = x >> k & 1;',
  '        if (bt[u][!b]) { res |= 1 << k; u = bt[u][!b]; }  // đi nhánh ngược',
  '        else u = bt[u][b];',
  '    }',
  '    return res;',
  '}',
].join('\n');

const lines = code.split('\n');
/** Tìm số dòng (từ 1) chứa `needle`, bắt đầu từ chỉ số `from`. */
const L = (needle: string, from = 0): number => {
  const k = lines.findIndex((l, i) => i >= from && l.includes(needle));
  if (k < 0) throw new Error(needle);
  return k + 1;
};
const QX = L('int maxXor');
const IB = L('void insertBit');

const WORDS = ['to', 'tea', 'ten'];
const PREFIXES = ['te', 'tu'];
const NUMS = [6, 1, 4];
const B = 3;

// Đỉnh được khai báo sẵn theo tiền tố; id dạng "w:<tiền tố>" và "b:<dãy bit>".
const W_POS: [string, number, number][] = [
  ['', 22, 8],
  ['t', 22, 26],
  ['to', 10, 44],
  ['te', 32, 44],
  ['tea', 24, 62],
  ['ten', 40, 62],
];
const B_POS: [string, number, number][] = [
  ['', 70, 8],
  ['0', 54, 26],
  ['1', 84, 26],
  ['00', 54, 44],
  ['001', 54, 62],
  ['10', 76, 44],
  ['100', 76, 62],
  ['11', 92, 44],
  ['110', 92, 62],
];
const wid = (p: string): string => `w:${p}`;
const bid = (p: string): string => `b:${p}`;
const nodes: VizNode[] = [
  ...W_POS.map(([p, x, y]) => ({ id: wid(p), label: p === '' ? 'gốc' : p[p.length - 1], x, y })),
  ...B_POS.map(([p, x, y]) => ({ id: bid(p), label: p === '' ? 'gốc' : p[p.length - 1], x, y })),
];
const edges: VizEdge[] = [
  ...W_POS.filter(([p]) => p !== '').map(([p]) => ({
    id: `${wid(p.slice(0, -1))}>${p}`,
    from: wid(p.slice(0, -1)),
    to: wid(p),
  })),
  ...B_POS.filter(([p]) => p !== '').map(([p]) => ({
    id: `${bid(p.slice(0, -1))}>${p}`,
    from: bid(p.slice(0, -1)),
    to: bid(p),
  })),
];
const wEdge = (p: string): string => `${wid(p.slice(0, -1))}>${p}`;
const bEdge = (p: string): string => `${bid(p.slice(0, -1))}>${p}`;
const bits = (x: number): string => x.toString(2).padStart(B, '0');
const graph: VizGraph = { directed: true, nodes, edges };

/**
 * Giới hạn của "Dữ liệu của em": cây chữ tối đa 4 tầng (tính gốc) và tổng số lá ≤ 8.
 * Ở màn 360px, cây chữ 4 tầng dưới gốc có 3–4 nhánh thì nhãn c=… của nhánh giữa
 * không còn chỗ, đè lên nút; 3 tầng thì mọi nhãn còn chỗ đặt.
 */
const LIMIT = { words: 4, wordLen: 3, prefixes: 2, nums: 4 } as const;

/** Dữ liệu của lượt chạy: dữ liệu của em, hoặc dữ liệu mẫu khi không truyền `input`. */
function dataOf(input?: VizInputValues) {
  return {
    words: inputWords(input, 'words', WORDS),
    prefixes: inputWords(input, 'prefixes', PREFIXES),
    nums: inputList(input, 'nums', NUMS),
  };
}

/** Mọi tiền tố khác rỗng của các xâu, không trùng, theo thứ tự từ điển (con trái là chữ nhỏ hơn). */
function prefixesOf(strs: readonly string[]): string[] {
  const all = new Set<string>();
  for (const s of strs) for (let k = 1; k <= s.length; k++) all.add(s.slice(0, k));
  return [...all].sort((x, y) => (x < y ? -1 : x > y ? 1 : 0));
}

/**
 * Cảnh của dữ liệu đang chạy: mọi nút mà hai trie sẽ tạo (vẽ mờ tới khi được tạo).
 * Dữ liệu mẫu giữ hình vẽ tay; dữ liệu khác thì xếp hai cây cạnh nhau, trie chữ
 * bên trái, trie nhị phân bên phải, vẽ từ trên xuống.
 *
 * Parameters
 * ----------
 * data : dữ liệu đang chạy.
 * place : tính toạ độ (false: mọi nút ở (0, 0), đủ cho `buildTrace`).
 */
function sceneOf(data: ReturnType<typeof dataOf>, place: boolean): VizGraph {
  const same = (x: readonly (string | number)[], y: readonly (string | number)[]) =>
    x.length === y.length && x.every((v, i) => v === y[i]);
  if (same(data.words, WORDS) && same(data.nums, NUMS)) return graph;
  const wp = prefixesOf(data.words);
  const bp = prefixesOf(data.nums.map(bits));
  const ns: VizNode[] = [
    { id: wid(''), label: 'gốc', x: 0, y: 0 },
    ...wp.map((p) => ({ id: wid(p), label: p[p.length - 1], x: 0, y: 0 })),
    { id: bid(''), label: 'gốc', x: 0, y: 0 },
    ...bp.map((p) => ({ id: bid(p), label: p[p.length - 1], x: 0, y: 0 })),
  ];
  const es: VizEdge[] = [
    ...wp.map((p) => ({ id: wEdge(p), from: wid(p.slice(0, -1)), to: wid(p) })),
    ...bp.map((p) => ({ id: bEdge(p), from: bid(p.slice(0, -1)), to: bid(p) })),
  ];
  if (!place) return { directed: true, nodes: ns, edges: es };
  const at = layoutNodes(
    ns.map((v) => v.id),
    es,
    { mode: 'tree', root: [wid(''), bid('')] },
  );
  // Tách hai cây thêm một khoảng để thấy rõ là hai trie riêng.
  const GAP = 8;
  return {
    directed: true,
    nodes: ns.map((v, i) => ({ ...v, x: at[i].x + (v.id.startsWith('b:') ? GAP : 0), y: at[i].y })),
    edges: es,
  };
}

const input: VizInputSpec = {
  fields: [
    {
      id: 'words',
      label: 'Các từ chèn vào trie',
      kind: 'text-list',
      default: WORDS,
      noun: 'từ',
      minLength: 1,
      maxLength: LIMIT.words,
      lengthWhy: 'để cây chữ vừa màn hình điện thoại',
      itemMaxLength: LIMIT.wordLen,
      itemLengthWhy: `vì mỗi ký tự là một tầng của cây, quá ${LIMIT.wordLen} tầng thì nhãn c=… đè lên nút ở màn điện thoại`,
      alphabet: { ...TEXT_ALPHABET.lower, why: "vì code đổi ký tự thành chỉ số bằng ch - 'a' (26 nhánh a đến z)" },
      hint: `1 đến ${LIMIT.words} từ, mỗi từ 1 đến ${LIMIT.wordLen} chữ thường a đến z, cách nhau bằng dấu cách.`,
    },
    {
      id: 'prefixes',
      label: 'Tiền tố cần đếm: countPrefix(p)',
      kind: 'text-list',
      default: PREFIXES,
      noun: 'tiền tố',
      minLength: 1,
      maxLength: LIMIT.prefixes,
      lengthWhy: 'vì hai lần tìm đã đủ thấy cả lúc tìm thấy và lúc hết nhánh',
      itemMaxLength: LIMIT.wordLen,
      itemLengthWhy: `vì cây chữ cao nhiều nhất ${LIMIT.wordLen} tầng`,
      alphabet: { ...TEXT_ALPHABET.lower, why: "vì code đổi ký tự thành chỉ số bằng ch - 'a'" },
      hint: 'Một hoặc hai tiền tố; tiền tố không có trong cây thì hàm trả về 0.',
    },
    {
      id: 'nums',
      label: 'Các số cho trie nhị phân (tìm cặp XOR lớn nhất)',
      kind: 'int-list',
      default: NUMS,
      min: 0,
      max: (1 << B) - 1,
      rangeWhy: `vì code dùng B = ${B} bit, chỉ biểu diễn được số từ 0 đến ${(1 << B) - 1}`,
      minLength: 2,
      maxLength: LIMIT.nums,
      lengthWhy: 'vì cần ít nhất 2 số mới có một cặp, và trie nhị phân bên phải chỉ đủ chỗ cho 4 lá',
      hint: `2 đến ${LIMIT.nums} số từ 0 đến ${(1 << B) - 1}, cách nhau bằng dấu cách.`,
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

function buildTrace(input?: VizInputValues): TraceStep[] {
  const data = dataOf(input);
  const { words: WORDS, prefixes: PREFIXES, nums: NUMS } = data;
  const scene = sceneOf(data, false);
  const { nodes, edges } = scene;
  // Dữ liệu mẫu giữ nhãn cuối từ dạng c=1 · "từ" như trước. Dữ liệu riêng có tới 4 lá
  // tầng 4 đứng sát nhau, nhãn dài đè lên nút ở màn 360px, nên chỉ ghi c=1✓.
  const sample = scene === graph;
  const steps: TraceStep[] = [];
  // Trie chữ cài bằng mảng con như code C++; nhớ thêm tiền tố của mỗi nút để vẽ.
  const nxt: number[][] = [Array<number>(26).fill(0)];
  const cnt: number[] = [0];
  const ed: number[] = [0];
  const wPre: string[] = [''];
  // Trie nhị phân.
  const bt: number[][] = [[0, 0]];
  const bPre: string[] = [''];

  const exists = new Set<string>([wid(''), bid('')]);
  let hot: Record<string, NodeState> = {};
  let hotEdge: Record<string, EdgeState> = {};
  let vars: Record<string, string> = {};
  const inserted: string[] = [];
  const insertedNums: number[] = [];
  let bitCells: { label: string; value: string; state: 'default' | 'active' }[] = [];

  const snap = (line: number, description: string): void => {
    const ns: Record<string, NodeState> = {};
    const es: Record<string, EdgeState> = {};
    const badges: Record<string, string> = {};
    for (const n of nodes) ns[n.id] = exists.has(n.id) ? 'default' : 'muted';
    for (const e of edges) es[e.id] = exists.has(e.to) ? 'default' : 'muted';
    for (let u = 1; u < wPre.length; u++) {
      const p = wPre[u];
      const end = sample ? ` · "${p}"` : '✓';
      badges[wid(p)] = ed[u] > 0 ? `c=${cnt[u]}${end}` : `c=${cnt[u]}`;
    }
    for (let u = 1; u < bPre.length; u++) {
      const p = bPre[u];
      if (p.length === B) badges[bid(p)] = `=${parseInt(p, 2)}`;
    }
    Object.assign(ns, hot);
    Object.assign(es, hotEdge);
    const structures: StructureView[] = [
      {
        kind: 'list',
        title: 'Các từ đã chèn',
        items: inserted.map((w) => ({ label: w })),
      },
      {
        kind: 'list',
        title: 'Các số đã chèn (nhị phân)',
        items: insertedNums.map((x) => ({ label: String(x), value: bits(x) })),
      },
    ];
    if (bitCells.length > 0) {
      structures.push({ kind: 'array', title: 'Bit của x (k = 2, 1, 0)', items: bitCells.map((c) => ({ ...c })) });
    }
    steps.push({ line, description, nodes: ns, edges: es, badges, structures, variables: { ...vars } });
  };
  /** Bước vừa chụp; chỉ trả về khi bước liền trước chưa có câu hỏi. */
  const askable = (): TraceStep | null =>
    steps.length >= 2 && !steps[steps.length - 2].predict ? steps[steps.length - 1] : null;
  let askedReuse = false;
  let askedCount = false;
  let askedMiss = false;
  let askedGreedy = false;
  let askedForced = false;

  snap(
    L('int nxt[MAXN]'),
    'Mỗi nút của trie là một hàng nxt[u][0..25], với nxt[u][c] là nút con theo chữ c, bằng 0 nếu chưa có. ' +
      'Bên trái sẽ dựng trie chữ, bên phải là trie nhị phân 3 bit.',
  );

  // ---------- Chèn từ ----------
  for (const s of WORDS) {
    let u = 0;
    hot = { [wid('')]: 'active' };
    hotEdge = {};
    vars = { s, u: '0' };
    snap(L('int u = 0;'), `Chèn "${s}": bắt đầu từ gốc (u = 0), đi theo từng ký tự.`);
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      const c = ch.charCodeAt(0) - 97;
      const p = s.slice(0, i + 1);
      let created = false;
      if (!nxt[u][c]) {
        nxt[u][c] = nxt.length;
        nxt.push(Array<number>(26).fill(0));
        cnt.push(0);
        ed.push(0);
        wPre.push(p);
        exists.add(wid(p));
        created = true;
      }
      const prev = u;
      u = nxt[u][c];
      cnt[u]++;
      hot[wid(wPre[prev])] = 'visited';
      hot[wid(p)] = 'active';
      hotEdge[wEdge(p)] = 'tree';
      vars = { s, ch, c: String(c), u: String(u), 'cnt[u]': String(cnt[u]) };
      snap(
        created ? L('if (!nxt[u][c])') : L('u = nxt[u][c]; cnt[u]++;'),
        created
          ? `Nút ${prev} chưa có con theo '${ch}' nên tạo nút mới ${u} (tiền tố "${p}") rồi đi xuống. ` +
              `cnt[${u}] = ${cnt[u]} vì có ${cnt[u]} từ đi qua tiền tố này.`
          : `Nút ${u} của tiền tố "${p}" đã có sẵn (dùng chung với từ trước), nên chỉ đi xuống và tăng ` +
              `cnt[${u}] lên ${cnt[u]}.`,
      );
      // Điểm dừng: lần đầu đi vào nút có sẵn (nhiễu: tạo nút trùng, quên tăng cnt).
      const st = askable();
      if (!askedReuse && !created && st) {
        askedReuse = true;
        askNext(
          st,
          `Chèn "${s}": đang ở nút ${prev} (tiền tố "${wPre[prev]}"), ký tự kế là ` +
            `'${ch}'. Chuyện gì xảy ra?`,
          `Đi xuống nút có sẵn ${u}, cnt[${u}] = ${cnt[u]}`,
          [`Tạo nút mới cho '${ch}'`, `Đi xuống nút có sẵn ${u}, cnt[${u}] = ${cnt[u] - 1}`],
          1,
          `nxt[${prev}][${c}] khác 0 vì từ trước đã tạo cạnh '${ch}', nên dùng chung nút ` +
            `${u}. cnt[u]++ vẫn chạy vì thêm một từ đi qua tiền tố "${p}".`,
        );
      }
    }
    ed[u]++;
    inserted.push(s);
    hot[wid(s)] = 'highlight';
    snap(
      L('ed[u]++;'),
      `Hết xâu "${s}": đánh dấu ed[${u}] = ${ed[u]}, nghĩa là có một từ kết thúc đúng tại nút ${u}.` +
        (sample ? '' : ` Nhãn của nút thêm dấu ✓ (c=${cnt[u]}✓); đọc chữ từ gốc xuống nút này là ra "${s}".`),
    );
  }

  // ---------- Đếm từ có tiền tố ----------
  const prefixRes: [string, number][] = [];
  for (const p of PREFIXES) {
    let u = 0;
    hot = { [wid('')]: 'active' };
    hotEdge = {};
    vars = { p, u: '0' };
    snap(L('int u = 0;', L('int countPrefix')), `countPrefix("${p}"): đi từ gốc theo các ký tự của "${p}".`);
    let result = -1;
    for (let i = 0; i < p.length; i++) {
      const ch = p[i];
      const nu = nxt[u][ch.charCodeAt(0) - 97];
      const pre = p.slice(0, i + 1);
      if (!nu) {
        hot[wid(wPre[u])] = 'active';
        vars = { p, ch, u: '0' };
        snap(
          L('return 0;  // hết nhánh'),
          `Nút ${u} (tiền tố "${wPre[u]}") không có con theo '${ch}', nên không từ nào bắt đầu bằng "${pre}". Trả về 0.`,
        );
        // Điểm dừng: lần đầu hết nhánh khi tìm (nhiễu: tạo nút như insert, trả cnt nút cha).
        const st = askable();
        if (!askedMiss && st) {
          askedMiss = true;
          askNext(
            st,
            `countPrefix("${p}"): đang ở nút ${u} (tiền tố "${wPre[u]}"), ký tự kế ` +
              `là '${ch}'. Chuyện gì xảy ra?`,
            `Không có cạnh '${ch}': trả về 0`,
            [`Tạo nút mới cho '${ch}' rồi đi tiếp`, `Trả về cnt[${u}] = ${cnt[u]}`],
            2,
            `nxt[${u}]['${ch}' - 'a'] = 0 nên u thành 0 và hàm trả về 0 ngay. Hàm tìm ` +
              'chỉ đọc trie, không tạo nút như insert.',
          );
        }
        result = 0;
        break;
      }
      hot[wid(wPre[u])] = 'visited';
      u = nu;
      hot[wid(pre)] = 'active';
      hotEdge[wEdge(pre)] = 'active';
      vars = { p, ch, u: String(u) };
      snap(L("if (!(u = nxt[u][ch - 'a']))"), `Có cạnh '${ch}' nên đi xuống nút ${u} (tiền tố "${pre}").`);
    }
    if (result < 0) {
      result = cnt[u];
      const below = inserted.filter((w) => w.startsWith(p));
      // Tô các từ nằm trong cây con: chính là các từ có tiền tố p.
      for (const w of below) {
        for (let k = p.length + 1; k <= w.length; k++) hotEdge[wEdge(w.slice(0, k))] = 'highlight';
        hot[wid(w)] = 'highlight';
      }
      hot[wid(p)] = 'active';
      vars = { p, u: String(u), kq: String(result) };
      snap(
        L('return cnt[u];'),
        `Dừng ở nút ${u}: cnt[${u}] = ${result} là số từ đi qua nút này, tức có ${result} từ bắt đầu bằng ` +
          `"${p}" (${below.join(', ')}). Không cần duyệt cây con.`,
      );
      // Điểm dừng: lần đầu trả kết quả (nhiễu: dùng ed thay cnt, dùng cnt nút cha).
      const st = askable();
      if (!askedCount && st) {
        askedCount = true;
        const parent = nxt.findIndex((row) => row.includes(u));
        askNext(
          st,
          `countPrefix("${p}") đã đi hết "${p}", đang ở nút ${u}. ` +
            '`return cnt[u];` trả về mấy?',
          String(result),
          [String(ed[u]), String(cnt[parent])],
          0,
          `cnt[${u}] đếm số từ đã đi qua nút ${u} khi chèn, đúng bằng số từ có tiền tố ` +
            `"${p}". ed[${u}] = ${ed[u]} chỉ đếm từ kết thúc đúng tại nút này.`,
        );
      }
      const naive = inserted.filter((w) => w.startsWith(p)).length;
      if (naive !== result) throw new Error('countPrefix sai');
    }
    prefixRes.push([p, result]);
  }

  // ---------- Trie nhị phân: cặp XOR lớn nhất ----------
  hot = {};
  hotEdge = {};
  let best = -1;
  let bestPair = '';
  const insertBit = (x: number): void => {
    let u = 0;
    hot = { [bid('')]: 'active' };
    hotEdge = {};
    vars = { x: `${x} = ${bits(x)}`, u: '0' };
    bitCells = [];
    for (let k = B - 1; k >= 0; k--) {
      const b = (x >> k) & 1;
      let created = false;
      if (!bt[u][b]) {
        bt[u][b] = bt.length;
        bt.push([0, 0]);
        bPre.push(bPre[u] + String(b));
        exists.add(bid(bPre[u] + String(b)));
        created = true;
      }
      hot[bid(bPre[u])] = 'visited';
      u = bt[u][b];
      const p = bPre[u];
      hot[bid(p)] = 'active';
      hotEdge[bEdge(p)] = 'tree';
      bitCells = bits(x)
        .split('')
        .map((ch, i) => ({ label: String(B - 1 - i), value: ch, state: i === B - 1 - k ? 'active' : 'default' }));
      vars = { x: `${x} = ${bits(x)}`, k: String(k), b: String(b), u: String(u) };
      snap(
        created ? L('if (!bt[u][b])', IB) : L('u = bt[u][b];', IB),
        `Chèn ${x}: bit thứ ${k} là ${b}` +
          (created ? `, chưa có nhánh ${b} nên tạo nút mới (tiền tố ${p}).` : `, nhánh ${b} đã có nên đi tiếp.`),
      );
    }
    insertedNums.push(x);
    hot[bid(bPre[u])] = 'highlight';
    snap(L('u = bt[u][b];', IB), `Đã chèn ${x} = ${bits(x)}: mỗi số là một đường đi từ gốc xuống lá qua ${B} bit, bit cao trước.`);
  };
  const maxXor = (x: number): number => {
    let u = 0;
    let res = 0;
    hot = { [bid('')]: 'active' };
    hotEdge = {};
    vars = { x: `${x} = ${bits(x)}`, res: '0' };
    bitCells = [];
    snap(
      L('int u = 0, res = 0;', QX),
      `Tìm y đã chèn để ${x} XOR y lớn nhất. Tham lam từ bit cao: bit k của kết quả bằng 1 thì đáng giá hơn ` +
        'mọi bit thấp hơn cộng lại, nên ưu tiên đi nhánh có bit ngược với x.',
    );
    for (let k = B - 1; k >= 0; k--) {
      const b = (x >> k) & 1;
      const want = 1 - b;
      bitCells = bits(x)
        .split('')
        .map((ch, i) => ({ label: String(B - 1 - i), value: ch, state: i === B - 1 - k ? 'active' : 'default' }));
      hot[bid(bPre[u])] = 'visited';
      const oldRes = res;
      if (bt[u][want]) {
        res |= 1 << k;
        u = bt[u][want];
        hot[bid(bPre[u])] = 'active';
        hotEdge[bEdge(bPre[u])] = 'active';
        vars = { x: `${x} = ${bits(x)}`, k: String(k), b: String(b), res: `${res} = ${bits(res)}` };
        snap(
          L('if (bt[u][!b])', QX),
          `Bit ${k} của x là ${b} và có nhánh ${want}, nên đi sang đó. Bit ${k} của x XOR y bằng 1, ` +
            `res = ${bits(res)} = ${res}.`,
        );
        // Điểm dừng: lần đầu đi được nhánh ngược (nhiễu: đi cùng bit, cộng 1 thay vì 2^k).
        const st = askable();
        if (!askedGreedy && st) {
          askedGreedy = true;
          askNext(
            st,
            `maxXor(${x}): x = ${bits(x)}, xét bit k = ${k} (bit của x là ${b}), ` +
              `res = ${oldRes}. Đi nhánh nào và res thành mấy?`,
            `Nhánh ${want}, res = ${res}`,
            [`Nhánh ${b}, res = ${oldRes}`, `Nhánh ${want}, res = ${oldRes | 1}`],
            2,
            `Nút hiện tại có nhánh ${want} (ngược bit x) nên đi sang đó để bit ${k} của ` +
              `x XOR y bằng 1. Bit k có giá trị $2^{${k}} = ${1 << k}$, nên res = ${res}.`,
          );
        }
      } else {
        u = bt[u][b];
        hot[bid(bPre[u])] = 'active';
        hotEdge[bEdge(bPre[u])] = 'rejected';
        vars = { x: `${x} = ${bits(x)}`, k: String(k), b: String(b), res: `${res} = ${bits(res)}` };
        snap(
          L('else u = bt[u][b];', QX),
          `Bit ${k} của x là ${b} nhưng không có nhánh ${want}, nên buộc đi nhánh ${b}. Bit ${k} của kết quả là 0, ` +
            `res giữ nguyên ${res}.`,
        );
        // Điểm dừng: lần đầu không có nhánh ngược (nhiễu: vẫn cộng bit, dừng sớm).
        const st = askable();
        if (!askedForced && st) {
          askedForced = true;
          askNext(
            st,
            `maxXor(${x}): x = ${bits(x)}, xét bit k = ${k} (bit của x là ${b}), ` +
              `res = ${oldRes}. Đi nhánh nào và res thành mấy?`,
            `Nhánh ${b}, res = ${res}`,
            [`Nhánh ${want}, res = ${oldRes | (1 << k)}`, `Dừng, trả về ${oldRes}`],
            0,
            `Nút hiện tại không có nhánh ${want} nên buộc đi nhánh ${b}: bit ${k} của ` +
              `x XOR y là 0, res giữ ${res}. Vẫn phải đi tiếp tới bit 0.`,
          );
        }
      }
    }
    const y = parseInt(bPre[u], 2);
    hot[bid(bPre[u])] = 'highlight';
    vars = { x: String(x), y: String(y), res: String(res) };
    snap(L('return res;', QX), `maxXor(${x}) = ${res}: ghép với y = ${y} (${bits(x)} XOR ${bits(y)} = ${bits(res)}).`);
    if ((x ^ y) !== res) throw new Error('maxXor sai');
    return res;
  };

  vars = { a: `{${NUMS.join(', ')}}` };
  snap(
    L('int u = 0;', IB),
    `Bài cặp XOR lớn nhất của {${NUMS.join(', ')}}: duyệt từng x, hỏi maxXor(x) với các số đã chèn ` +
      'trước rồi mới chèn x. Số đầu tiên chưa có gì để ghép nên chỉ chèn.',
  );
  for (let i = 0; i < NUMS.length; i++) {
    const x = NUMS[i];
    if (i > 0) {
      const r = maxXor(x);
      if (r > best) {
        best = r;
        let y = -1;
        for (const z of insertedNums) if ((z ^ x) === r) y = z;
        bestPair = `${y} XOR ${x}`;
      }
    }
    insertBit(x);
  }
  // Kiểm tra bằng vét cạn mọi cặp.
  let brute = -1;
  for (let i = 0; i < NUMS.length; i++) {
    for (let j = i + 1; j < NUMS.length; j++) brute = Math.max(brute, NUMS[i] ^ NUMS[j]);
  }
  if (brute !== best) throw new Error('cặp XOR sai');
  hot = {};
  hotEdge = {};
  bitCells = [];
  vars = { ans: String(best) };
  snap(
    L('return res;', QX),
    `Kết quả: ${prefixRes.map(([p, r]) => `${r} từ có tiền tố "${p}"`).join(', ')}. ` +
      `Với {${NUMS.join(', ')}}, ` +
      `hỏi maxXor trước rồi mới chèn nên mọi cặp đều được xét; lớn nhất là ${bestPair} = ${best}. ` +
      'Mỗi thao tác tốn O(L) trên trie chữ và O(B) trên trie nhị phân, ' +
      'không phụ thuộc số phần tử đã chèn.',
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'trie',
  title: 'Trie (cây tiền tố) và trie nhị phân',
  code,
  graph,
  graphFor: (input) => sceneOf(dataOf(input), true),
  input,
  legend: [
    { kind: 'node', state: 'active', label: 'Nút u hiện tại' },
    { kind: 'node', state: 'visited', label: 'Nút đã đi qua' },
    { kind: 'node', state: 'highlight', label: 'Nút kết thúc từ hoặc số, nút kết quả' },
    { kind: 'node', state: 'muted', label: 'Nút chưa được tạo' },
    { kind: 'edge', state: 'tree', label: 'Đường chèn' },
    { kind: 'edge', state: 'active', label: 'Đường tìm kiếm, nhánh ngược bit' },
    { kind: 'edge', state: 'rejected', label: 'Buộc đi nhánh cùng bit' },
    { kind: 'edge', state: 'highlight', label: 'Cây con chứa các từ có tiền tố' },
  ],
  buildTrace,
};

export default viz;
