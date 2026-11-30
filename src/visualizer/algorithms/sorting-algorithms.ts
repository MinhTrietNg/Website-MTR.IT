import type {
  AlgorithmVisualization,
  BoardPointer,
  BoardRow,
  CellState,
  TraceStep,
  VizInputSpec,
  VizInputValues,
} from '../types';
import { EMPTY_GRAPH } from '../types';
import { inputList } from '../customInput';
import { VIZ_LIMITS } from '../constants';

const code = [
  'int a[N], b[N], tmp[N];',
  '',
  'void mergeSort(int l, int r) {',
  '    if (l >= r) return;',
  '    int m = (l + r) / 2;',
  '    mergeSort(l, m);',
  '    mergeSort(m + 1, r);',
  '    int i = l, j = m + 1, k = l;',
  '    while (i <= m && j <= r) {',
  '        if (a[i] <= a[j]) tmp[k++] = a[i++];',
  '        else tmp[k++] = a[j++];',
  '    }',
  '    while (i <= m) tmp[k++] = a[i++];',
  '    while (j <= r) tmp[k++] = a[j++];',
  '    for (int t = l; t <= r; t++) a[t] = tmp[t];',
  '}',
  '',
  'void insertionSort(int n) {',
  '    for (int i = 1; i < n; i++) {',
  '        int key = b[i], j = i - 1;',
  '        while (j >= 0 && b[j] > key) {',
  '            b[j + 1] = b[j];  // đẩy sang phải',
  '            j--;',
  '        }',
  '        b[j + 1] = key;',
  '    }',
  '}',
  '',
  '// main: a = b = dãy đầu vào (hàng a và b trên cảnh);',
  '//       mergeSort(0, n - 1); insertionSort(n);',
].join('\n');

const lines = code.split('\n');
const L = (needle: string): number => {
  const k = lines.findIndex((l) => l.includes(needle));
  if (k < 0) throw new Error(needle);
  return k + 1;
};

const SAMPLE_DATA = [7, 3, 8, 5, 1, 6, 2, 4];

/** Ô nhập "Dữ liệu của em": dãy cần sắp. */
const input: VizInputSpec = {
  fields: [
    {
      id: 'a',
      label: 'Dãy cần sắp',
      kind: 'int-list',
      default: SAMPLE_DATA,
      min: 1,
      max: 99,
      rangeWhy: 'vì mỗi số được vẽ thành một cột cao theo giá trị',
      minLength: 2,
      maxLength: 12,
      hint: '2 đến 12 số từ 1 đến 99, cách nhau bằng dấu cách hoặc dấu phẩy.',
    },
  ],
};

/**
 * Gắn câu "đoán bước kế" vào bước vừa chụp (bước cuối của `steps`). Đáp án
 * đúng được chèn ở vị trí `pos` giữa các lựa chọn nhiễu đã lọc trùng. Bỏ qua
 * nếu đây là bước đầu, bước liền trước đã có câu hỏi, hoặc còn dưới 2 lựa chọn.
 */
function attachPredict(
  steps: TraceStep[],
  prompt: string,
  correct: string,
  wrong: string[],
  pos: number,
  explain?: string,
): void {
  const k = steps.length - 1;
  if (k <= 0 || steps[k - 1].predict) return;
  const choices = wrong
    .filter((w, i) => w !== correct && wrong.indexOf(w) === i)
    .slice(0, 3);
  choices.splice(Math.min(pos, choices.length), 0, correct);
  if (choices.length < 2) return;
  steps[k].predict = { prompt, choices, answer: choices.indexOf(correct), explain };
}

function buildTrace(data?: VizInputValues): TraceStep[] {
  const DATA = inputList(data, 'a', SAMPLE_DATA);
  const N = DATA.length;
  const steps: TraceStep[] = [];
  const a = DATA.slice();
  const b = DATA.slice();
  const tmp: (number | null)[] = Array<number | null>(N).fill(null);
  let cmpMerge = 0;
  let cmpIns = 0;
  let detailCmp = 0; // số lần so sánh trộn có chụp bước
  let leftAsked = false; // đã hỏi một lần so sánh mà nửa trái thắng

  // Trạng thái hiển thị, đặt lại trước mỗi snapshot.
  let aSt: CellState[] = [];
  let tSt: CellState[] = [];
  let bSt: CellState[] = [];
  let aPtr: BoardPointer[] = [];
  let tPtr: BoardPointer[] = [];
  let bPtr: BoardPointer[] = [];
  let tmpShown: [number, number] | null = null;
  let vars: Record<string, string> = {};
  let caption = '';

  const clear = () => {
    aSt = Array<CellState>(N).fill('default');
    tSt = Array<CellState>(N).fill('muted');
    bSt = Array<CellState>(N).fill('default');
    aPtr = [];
    tPtr = [];
    bPtr = [];
  };
  clear();

  const snap = (line: number | number[], description: string) => {
    const rows: BoardRow[] = [
      {
        label: 'a (merge)',
        display: 'bars',
        cells: a.map((v, k) => ({ value: String(v), state: aSt[k] })),
        pointers: aPtr.map((p) => ({ ...p })),
      },
      {
        label: 'tmp',
        cells: tmp.map((v, k) => {
          const inside = tmpShown !== null && k >= tmpShown[0] && k <= tmpShown[1];
          return { value: inside && v !== null ? String(v) : '-', state: tSt[k] };
        }),
        pointers: tPtr.map((p) => ({ ...p })),
      },
      {
        label: 'b (chèn)',
        display: 'bars',
        cells: b.map((v, k) => ({ value: String(v), state: bSt[k] })),
        pointers: bPtr.map((p) => ({ ...p })),
      },
    ];
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures: [],
      variables: {
        ...vars,
        'so sánh (merge)': String(cmpMerge),
        'so sánh (chèn)': String(cmpIns),
      },
      board: {
        rows,
        colLabels: Array.from({ length: N }, (_, k) => String(k)),
        caption,
      },
    });
  };

  const fmt = (arr: number[], l: number, r: number) => arr.slice(l, r + 1).join(', ');

  caption = 'Merge sort chạy trên hàng a. Hàng b giữ cùng dãy để chạy insertion sort sau.';
  snap(
    L('void mergeSort'),
    `Dãy ban đầu {${DATA.join(', ')}} được chép vào cả a và b. Trước tiên merge sort sắp a ` +
      'theo kiểu chia để trị: chia đôi tới khi mỗi đoạn còn 1 phần tử, rồi trộn ngược lên.',
  );

  const markSorted = (l: number, r: number) => {
    // Các đoạn đã trộn xong được ghi nhớ để tô lại ở các bước sau.
    for (let k = l; k <= r; k++) done[k] = Math.max(done[k], r - l + 1);
  };
  const done: number[] = Array<number>(N).fill(1);
  const baseA = () => {
    clear();
    for (let k = 0; k < N; k++) if (done[k] === N) aSt[k] = 'sorted';
  };

  const mergeSort = (l: number, r: number) => {
    if (l >= r) return;
    const m = Math.floor((l + r) / 2);
    baseA();
    for (let k = l; k <= r; k++) aSt[k] = 'window';
    aPtr = [
      { index: l, label: 'l' },
      { index: m, label: 'm' },
      { index: r, label: 'r' },
    ];
    tmpShown = null;
    vars = { l: String(l), r: String(r), m: String(m) };
    snap(
      L('int m = (l + r) / 2;'),
      `Chia đoạn [${l}, ${r}] = {${fmt(a, l, r)}} tại m = (${l} + ${r}) / 2 = ${m}: ` +
        `sắp riêng nửa trái [${l}, ${m}] và nửa phải [${m + 1}, ${r}] rồi mới trộn.`,
    );
    mergeSort(l, m);
    mergeSort(m + 1, r);

    const len = r - l + 1;
    const detail = len >= 4;
    let i = l;
    let j = m + 1;
    let k = l;
    tmpShown = [l, k - 1];
    const show = (line: number | number[], text: string, wrote: number, src: number) => {
      baseA();
      for (let t = l; t <= r; t++) aSt[t] = 'window';
      for (let t = l; t < k; t++) tSt[t] = t === wrote ? 'swap' : 'default';
      for (let t = l; t < i; t++) aSt[t] = 'muted';
      for (let t = m + 1; t < j; t++) aSt[t] = 'muted';
      aSt[src] = 'selected';
      if (i <= m) aSt[i] = 'compare';
      if (j <= r) aSt[j] = 'compare';
      aPtr = [];
      if (i <= m) aPtr.push({ index: i, label: 'i' });
      if (j <= r) aPtr.push({ index: j, label: 'j' });
      tPtr = k <= r ? [{ index: k, label: 'k' }] : [];
      tmpShown = [l, k - 1];
      vars = { l: String(l), m: String(m), r: String(r), i: String(i), j: String(j), k: String(k) };
      snap(line, text);
    };

    while (i <= m && j <= r) {
      cmpMerge += 1;
      const ai = a[i];
      const aj = a[j];
      // Câu hỏi ở lần so sánh trộn (có chụp) thứ 2, 10 và lần đầu sau đó mà nửa
      // trái thắng, để đáp án không lần nào cũng là nửa phải.
      if (detail) detailCmp += 1;
      const askLeft = detail && !leftAsked && detailCmp > 3 && ai <= aj;
      if (askLeft) leftAsked = true;
      const askMerge = detail && (detailCmp === 2 || detailCmp === 10 || askLeft);
      const leftText = `${ai} (a[${i}], nửa trái)`;
      const rightText = `${aj} (a[${j}], nửa phải)`;
      const prompt =
        `Trộn [${l}, ${m}] và [${m + 1}, ${r}]: so a[${i}] = ${ai} với a[${j}] = ${aj}. ` +
        `Số nào được chép vào \`tmp[${k}]\`?`;
      const mergeQ = () => {
        if (!askMerge) return;
        attachPredict(
          steps,
          prompt,
          ai <= aj ? leftText : rightText,
          [ai <= aj ? rightText : leftText],
          askLeft ? 1 : 0,
          ai <= aj
            ? `Điều kiện \`a[i] <= a[j]\` đúng (${ai} ≤ ${aj}) nên lấy số của nửa trái; khi bằng nhau cũng lấy nửa trái để giữ ổn định.`
            : `${ai} > ${aj} nên điều kiện sai, rơi vào nhánh \`else\`: lấy số nhỏ hơn ở nửa phải.`,
        );
      };
      if (ai <= aj) {
        tmp[k] = ai;
        k += 1;
        i += 1;
        if (detail)
          show(
            [L('if (a[i] <= a[j])')],
            `So sánh a[${i - 1}] = ${ai} với a[${j}] = ${aj}: ${ai} ≤ ${aj} nên ${ai} là số nhỏ nhất còn lại, ` +
              `chép vào tmp[${k - 1}] và tăng i. So sánh bằng ≤ giúp hai số bằng nhau giữ thứ tự cũ, tức sắp xếp ổn định.`,
            k - 1,
            i - 1,
          );
        mergeQ();
      } else {
        tmp[k] = aj;
        k += 1;
        j += 1;
        if (detail)
          show(
            [L('if (a[i] <= a[j])'), L('else tmp[k++]')],
            `So sánh a[${i}] = ${ai} với a[${j - 1}] = ${aj}: ${ai} > ${aj} nên lấy ${aj} từ nửa phải, ` +
              `chép vào tmp[${k - 1}] và tăng j.`,
            k - 1,
            j - 1,
          );
        mergeQ();
      }
    }
    const leftOver = i <= m;
    while (i <= m) {
      tmp[k] = a[i];
      k += 1;
      i += 1;
      if (detail)
        show(
          L('while (i <= m) tmp'),
          `Nửa phải đã hết, phần còn lại của nửa trái vốn đã tăng dần nên chép thẳng ${a[i - 1]} ` +
            `vào tmp[${k - 1}] mà không cần so sánh.`,
          k - 1,
          i - 1,
        );
    }
    while (j <= r) {
      tmp[k] = a[j];
      k += 1;
      j += 1;
      if (detail)
        show(
          L('while (j <= r) tmp'),
          `Nửa trái đã hết, chép thẳng ${a[j - 1]} của nửa phải vào tmp[${k - 1}] mà không cần so sánh.`,
          k - 1,
          j - 1,
        );
    }
    const before = fmt(a, l, r);
    for (let t = l; t <= r; t++) a[t] = tmp[t] ?? a[t];
    markSorted(l, r);
    baseA();
    for (let t = l; t <= r; t++) {
      aSt[t] = len === N ? 'sorted' : 'swap';
      tSt[t] = 'default';
    }
    tmpShown = [l, r];
    aPtr = [
      { index: l, label: 'l' },
      { index: r, label: 'r' },
    ];
    tPtr = [];
    vars = { l: String(l), r: String(r) };
    const how = detail || len !== 2
      ? `Trộn xong ${len} phần tử`
      : `Trộn hai phần tử ${before.replace(', ', ' và ')} (${leftOver ? 'đổi chỗ' : 'giữ nguyên'})`;
    snap(
      [L('for (int t = l; t <= r; t++) a[t]')],
      `${how}, chép tmp về a. Đoạn [${l}, ${r}] giờ là {${fmt(a, l, r)}}, đã tăng dần.` +
        (len === N ? ` Merge sort xong với ${cmpMerge} phép so sánh.` : ''),
    );
  };

  mergeSort(0, N - 1);

  // Insertion sort trên b.
  caption = 'Insertion sort trên hàng b (hàng a đã sắp xong bằng merge sort).';
  const aDone = () => {
    clear();
    for (let k = 0; k < N; k++) aSt[k] = 'sorted';
    tmpShown = null;
  };
  for (let i = 1; i < N; i++) {
    const key = b[i];
    aDone();
    for (let k = 0; k < i; k++) bSt[k] = 'window';
    bSt[i] = 'active';
    bPtr = [{ index: i, label: 'i' }];
    vars = { i: String(i), key: String(key) };
    snap(
      L('int key = b[i]'),
      `Đoạn b[0..${i - 1}] = {${fmt(b, 0, i - 1)}} đã tăng dần. Lấy key = b[${i}] = ${key} ra ` +
        'để chèn vào đúng chỗ trong đoạn đó.',
    );
    let j = i - 1;
    let used = 0;
    const shifted: number[] = [];
    while (j >= 0) {
      cmpIns += 1;
      used += 1;
      if (!(b[j] > key)) break;
      shifted.push(b[j]);
      b[j + 1] = b[j];
      j -= 1;
    }
    b[j + 1] = key;
    aDone();
    for (let k = 0; k <= i; k++) bSt[k] = 'window';
    for (let k = j + 2; k <= i; k++) bSt[k] = 'swap';
    bSt[j + 1] = 'active';
    bPtr = [{ index: j + 1, label: 'j+1' }];
    if (i === N - 1) for (let k = 0; k < N; k++) bSt[k] = 'sorted';
    vars = { i: String(i), key: String(key), j: String(j) };
    const stop =
      j < 0
        ? `đi hết về đầu mảng (j = -1) vì ${key} nhỏ hơn mọi số trước nó`
        : `dừng ở b[${j}] = ${b[j]} ≤ ${key}`;
    const moved = shifted.length
      ? `${shifted.length} số lớn hơn ${key} (${shifted.join(', ')}) bị đẩy sang phải một ô, ${stop}`
      : `b[${i - 1}] = ${b[i - 1]} ≤ ${key} nên không phải đẩy số nào`;
    snap(
      [L('while (j >= 0 && b[j] > key)'), L('b[j + 1] = key;')],
      `${moved}. Đặt ${key} vào b[${j + 1}]. Lượt này tốn ${used} phép so sánh.`,
    );
    // Câu hỏi ở lượt i = 3 và 7: key được đặt vào ô nào? (hai đáp án khác nhau)
    if (i === 3 || i === 7) {
      attachPredict(
        steps,
        `Chèn key = ${key} vào đoạn đã tăng b[0..${i - 1}]. key sẽ nằm ở ô nào?`,
        `b[${j + 1}]`,
        [`b[${Math.max(j, 0)}]`, `b[${i}]`, `b[${j + 2 <= i ? j + 2 : 0}]`],
        i === 3 ? 2 : 1,
        `Mọi số lớn hơn ${key} đứng trước được đẩy sang phải một ô; vòng dừng ở j = ${j} nên key nằm ngay sau đó, tại b[${j + 1}].`,
      );
    }
  }

  aDone();
  for (let k = 0; k < N; k++) bSt[k] = 'sorted';
  vars = {};
  caption = 'Cả hai hàng đều đã tăng dần.';
  const tail =
    ` Merge sort dùng ${cmpMerge} phép so sánh, insertion sort ` +
    `dùng ${cmpIns}. Insertion sort phải đẩy từng số qua mọi số lớn hơn đứng trước (O(n²) khi dãy lộn xộn), ` +
    'còn merge sort luôn O(n log n) nhưng cần thêm mảng tmp.';
  const full = `Cả hai cách đều cho {${a.join(', ')}}.${tail}`;
  // Dãy dài (dữ liệu của em) thì bỏ phần liệt kê để lời dẫn không quá dài.
  snap(
    L('// main'),
    [...full].length <= VIZ_LIMITS.stepDescMax ? full : `Cả hai cách đều cho cùng một dãy tăng dần.${tail}`,
  );
  return steps;
}

const sortingAlgorithms: AlgorithmVisualization = {
  id: 'sorting-algorithms',
  title: 'Merge sort và insertion sort',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  input,
  buildTrace,
};

export default sortingAlgorithms;
