import type {
  AlgorithmVisualization,
  BoardCell,
  BoardPointer,
  BoardRow,
  CellState,
  TraceStep,
} from '../types';
import type { VizInputSpec, VizInputValues } from '../types';
import { EMPTY_GRAPH } from '../types';
import { TEXT_ALPHABET, inputText } from '../customInput';

const code = [
  'vector<int> prefixFunction(const string& s) {',
  '    int n = s.size();',
  '    vector<int> pi(n, 0);',
  '    for (int i = 1; i < n; i++) {',
  '        int j = pi[i - 1];',
  '        while (j > 0 && s[i] != s[j]) j = pi[j - 1];',
  '        if (s[i] == s[j]) j++;',
  '        pi[i] = j;',
  '    }',
  '    return pi;',
  '}',
  '',
  'vector<int> kmpSearch(const string& t, const string& p) {',
  '    vector<int> pi = prefixFunction(p);',
  '    int n = t.size(), m = p.size(), j = 0;',
  '    vector<int> res;',
  '    for (int i = 0; i < n; i++) {',
  '        while (j > 0 && t[i] != p[j]) j = pi[j - 1];',
  '        if (t[i] == p[j]) j++;',
  '        if (j == m) {',
  '            res.push_back(i - m + 1);',
  '            j = pi[j - 1]; // tìm tiếp lần xuất hiện sau',
  '        }',
  '    }',
  '    return res;',
  '}',
  '',
  '// main: kmpSearch("AABABABCABAB", "ABABCABAB");',
].join('\n');

const lines = code.split('\n');
const L = (needle: string): number => {
  const k = lines.findIndex((l) => l.includes(needle));
  if (k < 0) throw new Error(needle);
  return k + 1;
};

const SAMPLE_P = 'ABABCABAB';
const SAMPLE_T = 'AABABABCABAB';

const CHARS = {
  ...TEXT_ALPHABET.alnum,
  why: 'vì mỗi ô bảng chỉ hiện một ký tự, và dấu cách hay ký hiệu thì khó nhìn ra',
};

/** Ô nhập "Dữ liệu của em": văn bản t và mẫu p cần tìm trong t. */
const input: VizInputSpec = {
  fields: [
    {
      id: 't',
      label: 'Văn bản t',
      kind: 'text',
      default: SAMPLE_T,
      minLength: 2,
      maxLength: 16,
      lengthWhy: 'vì mỗi ký tự của t chiếm một cột, quá 16 cột thì bảng không vừa màn hình',
      alphabet: CHARS,
      hint: '2 đến 16 chữ cái không dấu hoặc chữ số, viết liền; phân biệt hoa thường.',
    },
    {
      id: 'p',
      label: 'Mẫu p (tìm trong t)',
      kind: 'text',
      default: SAMPLE_P,
      minLength: 1,
      maxLength: 10,
      lengthWhy: 'vì mẫu dài hơn 10 ký tự làm mô phỏng quá nhiều bước',
      alphabet: CHARS,
      hint: '1 đến 10 ký tự, không dài hơn t.',
    },
  ],
  check: (v) => {
    const { t, p } = v;
    if (typeof t !== 'string' || typeof p !== 'string' || p.length <= t.length) return [];
    return [
      {
        field: 'p',
        message:
          `Mẫu p (${p.length} ký tự) phải không dài hơn văn bản t (${t.length} ký tự), ` +
          'vì mẫu dài hơn văn bản thì không thể xuất hiện trong văn bản.',
      },
    ];
  },
};

/** Khung code khi chạy với dữ liệu của em: dòng gọi hàm dùng đúng hai xâu đã nhập. */
function codeFor(data: VizInputValues): string {
  const t = inputText(data, 't', SAMPLE_T);
  const p = inputText(data, 'p', SAMPLE_P);
  return code.replace(`"${SAMPLE_T}", "${SAMPLE_P}"`, `"${t}", "${p}"`);
}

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

function buildTrace(data?: VizInputValues): TraceStep[] {
  const PAT = inputText(data, 'p', SAMPLE_P);
  const TEXT = inputText(data, 't', SAMPLE_T);
  const steps: TraceStep[] = [];
  const m = PAT.length;
  const n = TEXT.length;
  /** Số cột của bảng: mỗi ký tự của văn bản một cột (mẫu không dài hơn văn bản). */
  const COLS = n;
  const pi: number[] = Array<number>(m).fill(0);
  const known: boolean[] = Array<boolean>(m).fill(false);
  const res: number[] = [];
  const found = new Set<number>();

  // Trạng thái hiển thị của bước hiện tại.
  let phase: 1 | 2 = 1;
  let offset = 0; // cột của p[0] trên bảng
  let ci = -1; // biến i
  let cj = 0; // biến j
  let patSt: Record<number, CellState> = {}; // theo chỉ số trong mẫu
  let piSt: Record<number, CellState> = {};
  let txtSt: Record<number, CellState> = {};
  let vars: Record<string, string> = {};

  const q = (c: string) => `'${c}'`;
  let phase1Back = 0; // số lần lùi j ở giai đoạn 1
  let askedJump = false;

  const snap = (line: number | number[], description: string) => {
    const tCells: BoardCell[] = [];
    for (let c = 0; c < COLS; c++) {
      let st: CellState = phase === 1 ? 'muted' : 'default';
      if (found.has(c)) st = 'selected';
      if (txtSt[c]) st = txtSt[c];
      tCells.push({ value: TEXT[c], state: st });
    }
    const pCells: BoardCell[] = [];
    const piCells: BoardCell[] = [];
    for (let c = 0; c < COLS; c++) {
      const k = c - offset;
      if (k < 0 || k >= m) {
        pCells.push({ value: '', state: 'muted' });
        piCells.push({ value: '', state: 'muted' });
        continue;
      }
      pCells.push({ value: PAT[k], state: patSt[k] ?? 'default' });
      piCells.push({
        value: known[k] ? String(pi[k]) : '',
        state: piSt[k] ?? (known[k] ? 'sorted' : 'default'),
      });
    }
    const tPtr: BoardPointer[] = [];
    const pPtr: BoardPointer[] = [];
    if (phase === 1) {
      if (ci >= 0) pPtr.push({ index: ci, label: 'i' });
      if (ci >= 0) pPtr.push({ index: cj, label: 'j' });
    } else if (ci >= 0 && ci < COLS) {
      tPtr.push({ index: ci, label: 'i' });
      if (offset + cj < COLS) pPtr.push({ index: offset + cj, label: 'j' });
    }
    const rows: BoardRow[] = [
      { label: 't', cells: tCells, pointers: tPtr },
      { label: phase === 1 ? 's = p' : 'p', cells: pCells, pointers: pPtr },
      { label: 'pi', cells: piCells },
    ];
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures: [
        {
          kind: 'list',
          title: 'res (vị trí xuất hiện)',
          items: res.map((r) => ({ label: String(r) })),
        },
      ],
      variables: { ...vars },
      board: {
        rows,
        colLabels: Array.from({ length: COLS }, (_, c) => String(c)),
        caption:
          phase === 1
            ? `Giai đoạn 1: tính pi trên mẫu ${PAT}`
            : `Giai đoạn 2: so khớp mẫu với văn bản ${TEXT}`,
      },
    });
  };

  // ---------- Giai đoạn 1: hàm tiền tố ----------
  known[0] = true;
  piSt = { 0: 'swap' };
  vars = { n: String(m) };
  snap(
    L('vector<int> pi(n, 0);'),
    `pi[k] là độ dài tiền tố thật dài nhất của s[0..k] đồng thời là hậu tố của nó (gọi là biên). ` +
      `pi[0] = 0 vì một ký tự không có tiền tố thật nào khác rỗng.`,
  );
  for (let i = 1; i < m; i++) {
    ci = i;
    let j = pi[i - 1];
    cj = j;
    // Tô biên độ dài len: tiền tố s[0..len-1] và hậu tố kết thúc tại end.
    const borderSt = (len: number, end = i - 1): Record<number, CellState> => {
      const r: Record<number, CellState> = {};
      for (let k = 0; k < len; k++) {
        r[k] = 'window';
        r[end - len + 1 + k] = 'window';
      }
      return r;
    };
    patSt = { ...borderSt(j), [i]: 'compare', [j]: 'compare' };
    piSt = { [i - 1]: 'highlight' };
    vars = { i: String(i), j: String(j) };
    snap(
      L('int j = pi[i - 1];'),
      j > 0
        ? `i = ${i}: s[0..${i - 1}] có biên dài pi[${i - 1}] = ${j} (tô nền). Thử nối dài biên này ` +
            `bằng cách so s[${i}] = ${q(PAT[i])} với s[${j}] = ${q(PAT[j])}.`
        : `i = ${i}: pi[${i - 1}] = 0 nên chưa có biên nào để nối dài; j = 0, ` +
            `so s[${i}] = ${q(PAT[i])} với s[0] = ${q(PAT[0])}.`,
    );
    while (j > 0 && PAT[i] !== PAT[j]) {
      const nj = pi[j - 1];
      patSt = { ...borderSt(j), [i]: 'compare', [j]: 'compare' };
      piSt = { [j - 1]: 'highlight' };
      vars = { i: String(i), j: String(j) };
      snap(
        L('while (j > 0 && s[i] != s[j])'),
        `s[${i}] = ${q(PAT[i])} ≠ s[${j}] = ${q(PAT[j])}: không nối dài được biên dài ${j}. ` +
          `Lùi về biên dài nhất kế tiếp: j = pi[${j - 1}] = ${nj} (ô pi được tô).`,
      );
      // Điểm dừng: lần lùi đầu tiên ở giai đoạn 1 (nhiễu: giảm j đi 1, giữ j).
      phase1Back += 1;
      if (phase1Back === 1) {
        askNext(
          steps[steps.length - 1],
          `\`s[${i}] = ${q(PAT[i])}\` ≠ \`s[${j}] = ${q(PAT[j])}\`. ` +
            'Lệnh `j = pi[j - 1]` đặt j bằng mấy?',
          String(nj),
          [String(j - 1), String(j), String(pi[j])],
          0,
          `Biên dài nhất kế tiếp của s[0..${j - 1}] là pi[${j - 1}] = ${nj}; ` +
            'KMP lùi theo pi chứ không giảm j từng đơn vị.',
        );
      }
      j = nj;
      cj = j;
    }
    const match = PAT[i] === PAT[j];
    if (match) j++;
    pi[i] = j;
    known[i] = true;
    patSt = match
      ? { ...borderSt(j, i), [i]: 'selected', [j - 1]: 'selected' }
      : { [i]: 'compare', 0: 'compare' };
    piSt = { [i]: 'swap' };
    cj = match ? j - 1 : j;
    vars = { i: String(i), j: String(j) };
    snap(
      [L('if (s[i] == s[j]) j++;'), L('pi[i] = j;')],
      match
        ? `s[${i}] = s[${j - 1}] = ${q(PAT[i])} nên biên dài thêm 1: pi[${i}] = ${j} ` +
            `(${PAT.slice(0, j)} vừa là tiền tố vừa là hậu tố của ${PAT.slice(0, i + 1)}).`
        : `s[${i}] = ${q(PAT[i])} ≠ s[0] = ${q(PAT[0])} và không còn biên nào để lùi, nên pi[${i}] = 0.`,
    );
    // Điểm dừng: pi[3] (nhiễu: quên j++, đặt 0, nhầm với i).
    if (i === 3) {
      const jb = match ? j - 1 : j;
      askNext(
        steps[steps.length - 1],
        `So \`s[${i}] = ${q(PAT[i])}\` với \`s[${jb}] = ${q(PAT[jb])}\`. ` +
          `Sau bước này \`pi[${i}]\` bằng mấy?`,
        String(j),
        [String(jb), '0', String(i)],
        2,
        match
          ? `Hai ký tự bằng nhau nên j++ thành ${j}: biên dài thêm 1 ký tự.`
          : `Hai ký tự khác nhau và j = 0 nên pi[${i}] = 0.`,
      );
    }
  }
  ci = -1;
  patSt = {};
  piSt = {};
  vars = {};
  // Lấy ví dụ ở vị trí cuối cùng có biên khác rỗng (dữ liệu mẫu: pi[8] = 4).
  let ex = m - 1;
  while (ex > 0 && pi[ex] === 0) ex--;
  snap(
    L('return pi;'),
    `Xong mảng pi = [${pi.join(', ')}]. ` +
      (pi[ex] > 0
        ? `Ví dụ pi[${ex}] = ${pi[ex]}: ${PAT.slice(0, pi[ex])} vừa là tiền tố vừa là hậu tố ` +
          `của ${PAT.slice(0, ex + 1)}. `
        : m === 1
          ? 'Mẫu chỉ có một ký tự nên không có biên nào. '
          : 'Mọi pi đều bằng 0 vì không có đoạn đầu nào của mẫu lặp lại ở phía sau. ') +
      `Mỗi lần lùi j giảm ít nhất 1 nên tổng thời gian là O(m).`,
  );

  // ---------- Giai đoạn 2: so khớp ----------
  phase = 2;
  let j = 0;
  offset = 0;
  ci = 0;
  cj = 0;
  vars = { n: String(n), m: String(m), j: '0' };
  snap(
    L('int n = t.size(), m = p.size(), j = 0;'),
    `Bắt đầu so khớp mẫu với văn bản. j là số ký tự của mẫu đang khớp liên tiếp, kết thúc tại t[i - 1]. ` +
      `Mẫu được vẽ dịch sao cho p[j] nằm ngay dưới t[i].`,
  );
  const matchedSt = (): void => {
    patSt = {};
    txtSt = {};
    for (let k = 0; k < j; k++) {
      patSt[k] = 'window';
      txtSt[offset + k] = 'window';
    }
  };
  for (let i = 0; i < n; i++) {
    ci = i;
    while (j > 0 && TEXT[i] !== PAT[j]) {
      const nj = pi[j - 1];
      offset = i - j;
      cj = j;
      matchedSt();
      patSt[j] = 'compare';
      txtSt[i] = 'compare';
      piSt = { [j - 1]: 'highlight' };
      vars = { i: String(i), j: String(j) };
      snap(
        L('while (j > 0 && t[i] != p[j])'),
        `t[${i}] = ${q(TEXT[i])} ≠ p[${j}] = ${q(PAT[j])}. ` +
          (nj > 0
            ? `Đoạn ${PAT.slice(0, j)} đã khớp có pi[${j - 1}] = ${nj}, nên ${nj} ký tự cuối của nó ` +
              `trùng với p[0..${nj - 1}]. Vì vậy nhảy j = pi[${j - 1}] = ${nj}, không cần lùi i.`
            : `Đoạn ${PAT.slice(0, j)} đã khớp có pi[${j - 1}] = 0 (không có biên), ` +
              `nên j = 0 và bắt đầu lại từ đầu mẫu, vẫn không lùi i.`),
      );
      // Điểm dừng: lần nhảy đầu tiên giữ lại được biên (nhiễu: về 0, lùi 1).
      if (nj > 0 && !askedJump) {
        askedJump = true;
        askNext(
          steps[steps.length - 1],
          `\`t[${i}] = ${q(TEXT[i])}\` ≠ \`p[${j}] = ${q(PAT[j])}\`, đang có ` +
            `\`j = ${j}\`. j nhảy về mấy?`,
          String(nj),
          ['0', String(j - 1), String(j)],
          3,
          `Đoạn ${PAT.slice(0, j)} đã khớp có pi[${j - 1}] = ${nj}: ${nj} ký tự cuối ` +
            `trùng p[0..${nj - 1}], nên giữ lại ${nj} ký tự thay vì về 0.`,
        );
      }
      j = nj;
      offset = i - j;
      cj = j;
      matchedSt();
      for (let k = 0; k < j; k++) patSt[k] = 'highlight';
      patSt[j] = 'compare';
      txtSt[i] = 'compare';
      piSt = {};
      vars = { i: String(i), j: String(j) };
      snap(
        L('while (j > 0 && t[i] != p[j])'),
        j > 0
          ? `Mẫu trượt để p[0] nằm ở cột ${offset}: ${PAT.slice(0, j)} (tô nổi bật) chắc chắn ` +
              `đã khớp với t[${offset}..${i - 1}], so tiếp p[${j}] = ${q(PAT[j])} với t[${i}].`
          : `j về 0: không còn tiền tố nào khớp, mẫu trượt để p[0] nằm dưới t[${i}].`,
      );
    }
    offset = i - j;
    cj = j;
    const match = TEXT[i] === PAT[j];
    matchedSt();
    if (match) {
      patSt[j] = 'selected';
      txtSt[i] = 'selected';
    } else {
      patSt[j] = 'compare';
      txtSt[i] = 'muted';
    }
    piSt = {};
    const before = j;
    if (match) j++;
    vars = { i: String(i), j: String(j) };
    snap(
      L('if (t[i] == p[j]) j++;'),
      match
        ? `t[${i}] = p[${before}] = ${q(TEXT[i])}: khớp thêm một ký tự, j = ${j}.`
        : `t[${i}] = ${q(TEXT[i])} ≠ p[0] = ${q(PAT[0])} và j = 0, nên không có lần xuất hiện nào ` +
            // Ký tự cuối của văn bản thì không còn i kế tiếp để sang.
            `bắt đầu ở đây.${i + 1 < n ? ` Sang i = ${i + 1}.` : ' Đã hết văn bản.'}`,
    );
    if (j === m) {
      const pos = i - m + 1;
      res.push(pos);
      for (let k = pos; k <= i; k++) found.add(k);
      patSt = {};
      for (let k = 0; k < m; k++) patSt[k] = 'selected';
      txtSt = {};
      vars = { i: String(i), j: String(j) };
      snap(
        L('res.push_back(i - m + 1);'),
        `j = m = ${m}: cả mẫu đã khớp với t[${pos}..${i}]. Ghi nhận vị trí ${i} - ${m} + 1 = ${pos}.`,
      );
      if (res.length === 1) {
        askNext(
          steps[steps.length - 1],
          `Cả mẫu vừa khớp, kết thúc tại \`i = ${i}\` (\`m = ${m}\`). ` +
            'Vị trí ghi vào `res` là bao nhiêu?',
          String(pos),
          [String(i - m), String(i), String(pos + 1)],
          1,
          `Mẫu dài ${m} kết thúc ở ${i} thì bắt đầu ở ${i} - ${m} + 1 = ${pos}; ` +
            'quên +1 sẽ lệch một ô.',
        );
      }
      const nj = pi[j - 1];
      piSt = { [j - 1]: 'highlight' };
      vars = { i: String(i), j: String(nj) };
      snap(
        L('// tìm tiếp'),
        nj > 0
          ? `Để tìm cả các lần xuất hiện chồng nhau, không đặt j = 0 mà nhảy j = pi[${j - 1}] = ${nj}, ` +
            `vì ${PAT.slice(0, nj)} ở cuối đoạn vừa khớp đã là tiền tố của mẫu.`
          : `Tìm tiếp lần xuất hiện sau: j = pi[${j - 1}] = 0, vì không có phần cuối nào của ` +
            'đoạn vừa khớp trùng với phần đầu của mẫu để giữ lại.',
      );
      j = nj;
      cj = j;
    }
  }
  ci = -1;
  patSt = {};
  txtSt = {};
  piSt = {};
  offset = n - j;
  vars = { j: String(j) };
  snap(
    L('return res;'),
    (res.length > 0
      ? `Kết thúc: mẫu ${PAT} xuất hiện trong ${TEXT} tại vị trí ${res.join(', ')}. `
      : `Kết thúc: mẫu ${PAT} không xuất hiện trong ${TEXT} nên res rỗng. `) +
      `i chỉ tăng, j tăng tổng cộng ≤ n và mỗi lần nhảy giảm j, nên KMP chạy O(n + m).`,
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'kmp',
  title: 'Hàm tiền tố và thuật toán KMP',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  input,
  codeFor,
  buildTrace,
};

export default viz;
