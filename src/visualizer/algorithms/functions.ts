import type {
  AlgorithmVisualization,
  BoardCell,
  BoardRow,
  BoardView,
  CellState,
  TraceStep,
  VizInputSpec,
  VizInputValues,
} from '../types';
import { EMPTY_GRAPH } from '../types';
import { inputInt } from '../customInput';

const SAMPLE_X = 84;
const SAMPLE_Y = 36;
const SAMPLE_P = 15;
const SAMPLE_Q = 28;

/** Khoảng giá trị chung của bốn số: dương để ucln có nghĩa, tối đa ba chữ số. */
const NUM = {
  kind: 'int',
  min: 1,
  max: 999,
  rangeWhy: 'vì ước chung lớn nhất tính trên số nguyên dương, và ô của bảng vừa ba chữ số',
} as const;

/** Ô nhập "Dữ liệu của em": x, y của main và hai số của lời gọi ucln thứ hai. */
const input: VizInputSpec = {
  fields: [
    { ...NUM, id: 'x', label: 'x trong main', default: SAMPLE_X, hint: 'Từ 1 đến 999.' },
    {
      ...NUM,
      id: 'y',
      label: 'y trong main',
      default: SAMPLE_Y,
      hint: 'Từ 1 đến 999, khác x.',
    },
    {
      ...NUM,
      id: 'p',
      label: 'Lời gọi thứ hai: ucln(p, q), số p',
      default: SAMPLE_P,
      hint: 'Từ 1 đến 999.',
    },
    { ...NUM, id: 'q', label: 'Số q', default: SAMPLE_Q, hint: 'Từ 1 đến 999.' },
  ],
  check: (v) => {
    if (typeof v.x !== 'number' || typeof v.y !== 'number' || v.x !== v.y) return [];
    // Một lời báo dưới ô y là đủ: lặp lại dưới cả hai ô thì chiếm nửa bảng nhập ở 360px.
    const message =
      `y đang bằng x (cùng bằng ${v.x}). Hãy nhập hai số khác nhau, vì đổi chỗ hai số ` +
      'bằng nhau thì không nhìn ra được hàm nào đổi thật.';
    return [{ field: 'y', message }];
  },
};

/** Mã C++ với dữ liệu cho trước (dữ liệu mẫu hoặc dữ liệu của em). */
const makeCode = (x: number, y: number, p: number, q: number): string => `#include <iostream>
using namespace std;

int ucln(int a, int b) {
    while (b != 0) {
        int r = a % b;
        a = b;
        b = r;
    }
    return a;
}

void doiTri(int a, int b) {       // tham trị: a, b là bản sao
    int t = a; a = b; b = t;      // chỉ đổi bản sao
}

void hoanDoi(int &a, int &b) {    // tham chiếu: a, b là tên khác của x, y
    int t = a;                    // t = giá trị của x
    a = b;                        // ghi vào x
    b = t;                        // ghi vào y
}

int main() {
    int x = ${x}, y = ${y};
    int g = ucln(x, y);
    cout << "UCLN(" << x << ", " << y << ") = " << g << "\\n";
    int h = ucln(${p}, ${q});
    cout << "UCLN(${p}, ${q}) = " << h << "\\n";
    doiTri(x, y);
    cout << "Sau doiTri: " << x << " " << y << "\\n";
    hoanDoi(x, y);
    cout << "Sau hoanDoi: " << x << " " << y << "\\n";
    return 0;
}`;

const code = makeCode(SAMPLE_X, SAMPLE_Y, SAMPLE_P, SAMPLE_Q);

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

/** Khung của một lời gọi ucln đang chạy. */
interface Frame {
  call: string;
  a: number;
  b: number;
  r: number | null;
}

/** Khung của doiTri (bản sao) hoặc hoanDoi (tham chiếu tới x, y của main). */
interface SwapFrame {
  call: string;
  ref: boolean;
  /** Chỉ dùng khi ref = false: giá trị bản sao. */
  a: number;
  b: number;
  t: number | null;
}

function buildTrace(data?: VizInputValues): TraceStep[] {
  const X = inputInt(data, 'x', SAMPLE_X);
  const Y = inputInt(data, 'y', SAMPLE_Y);
  const P = inputInt(data, 'p', SAMPLE_P);
  const Q = inputInt(data, 'q', SAMPLE_Q);
  const lines = makeCode(X, Y, P, Q).split('\n');
  const L = (needle: string): number => {
    const found = lines.flatMap((l, k) => (l.includes(needle) ? [k + 1] : []));
    if (found.length !== 1) throw new Error(needle);
    return found[0];
  };
  /** Dòng có nội dung (bỏ khoảng trắng hai đầu) đúng bằng `exact`. */
  const LE = (exact: string): number => {
    const found = lines.flatMap((l, k) => (l.trim() === exact ? [k + 1] : []));
    if (found.length !== 1) throw new Error(exact);
    return found[0];
  };
  const steps: TraceStep[] = [];
  const main: Record<string, number | null> = { x: X, y: Y, g: null, h: null };
  let frame: Frame | null = null;
  let sw: SwapFrame | null = null;
  // Đã gắn câu hỏi cho lần chia đầu tiên / lần đầu a < b hay chưa.
  let askedMod = false;
  let askedSmall = false;

  const cell = (name: string, v: number | null, state: CellState): BoardCell => ({
    value: `${name} = ${v === null ? '?' : v}`,
    state: v === null ? 'muted' : state,
  });

  const snap = (
    line: number | number[],
    description: string,
    mark: Record<string, CellState> = {},
    caption = '',
  ): void => {
    const rows: BoardRow[] = [];
    // Ngăn xếp lời gọi: khung mới nhất nằm trên cùng.
    if (frame) {
      rows.push({
        label: 'ucln',
        cells: [
          cell('a', frame.a, mark.a ?? 'window'),
          cell('b', frame.b, mark.b ?? 'window'),
          cell('r', frame.r, mark.r ?? 'window'),
        ],
      });
    }
    if (sw) {
      rows.push({
        label: sw.call.split('(')[0],
        cells: sw.ref
          ? [
              { value: 'a là x', state: mark.a ?? 'highlight' },
              { value: 'b là y', state: mark.b ?? 'highlight' },
              cell('t', sw.t, mark.t ?? 'window'),
            ]
          : [
              cell('a', sw.a, mark.a ?? 'window'),
              cell('b', sw.b, mark.b ?? 'window'),
              cell('t', sw.t, mark.t ?? 'window'),
            ],
      });
    }
    const busy = frame !== null || sw !== null;
    rows.push({
      label: 'main',
      cells: ['x', 'y', 'g', 'h'].map((k) =>
        cell(k, main[k], mark[k] ?? (busy ? 'default' : 'sorted')),
      ),
    });
    const running = frame ?? sw;
    const board: BoardView = {
      rows,
      caption:
        caption ||
        (running
          ? `Đang chạy ${running.call}; main đứng chờ bên dưới`
          : 'Chỉ có main đang chạy'),
    };
    const show = (v: number | null): string => (v === null ? '—' : String(v));
    let a = '—';
    let b = '—';
    if (frame) {
      a = String(frame.a);
      b = String(frame.b);
    } else if (sw) {
      a = sw.ref ? `x (${show(main.x)})` : String(sw.a);
      b = sw.ref ? `y (${show(main.y)})` : String(sw.b);
    }
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures: [],
      variables: {
        x: show(main.x),
        y: show(main.y),
        g: show(main.g),
        h: show(main.h),
        a,
        b,
        r: frame ? show(frame.r) : '—',
        t: sw ? show(sw.t) : '—',
      },
      board: JSON.parse(JSON.stringify(board)) as BoardView,
    });
  };

  /** Chạy một lời gọi ucln(p, q), trả về kết quả. */
  const runCall = (p: number, q: number, callLine: number): number => {
    frame = { call: `ucln(${p}, ${q})`, a: p, b: q, r: null };
    const f: Frame = frame;
    snap(
      [callLine, L('int ucln(int a, int b)')],
      `main gọi ucln và chép giá trị sang tham số: a = ${p}, b = ${q}. Hàng ucln mới ` +
        'được đặt lên trên hàng main. main dừng lại chờ kết quả.',
      { a: 'swap', b: 'swap' },
    );
    let round = 0;
    while (f.b !== 0) {
      round++;
      const oa = f.a;
      const ob = f.b;
      f.r = oa % ob;
      f.a = ob;
      f.b = f.r;
      snap(
        [L('while (b != 0)'), L('int r = a % b;'), LE('a = b;'), LE('b = r;')],
        `Vòng ${round}: b = ${ob} ≠ 0 nên chạy thân while. r = ${oa} % ${ob} = ${f.r}. ` +
          `Rồi a = ${f.a}, b = ${f.b}.` +
          (oa < ob ? ` Vì ${oa} < ${ob} nên vòng này chỉ đổi chỗ a và b.` : ''),
        { a: 'swap', b: 'swap', r: 'swap' },
      );
      if (!askedMod && oa >= ob) {
        // Điểm dừng: lần đầu chạy a % b (nhiễu: lấy thương, chia thực, lấy hiệu).
        askedMod = true;
        askNext(
          steps[steps.length - 1],
          `Trong \`ucln\`: \`a = ${oa}\`, \`b = ${ob}\`, \`b != 0\` nên vào thân while. ` +
            'Lệnh `int r = a % b;` cho `r` bằng mấy?',
          String(f.r),
          [String(Math.trunc(oa / ob)), String(oa - ob), (oa / ob).toFixed(2).replace('.', ',')],
          2,
          `% lấy phần dư: ${oa} = ${Math.trunc(oa / ob)} × ${ob} + ${f.r}, nên r = ${f.r}. ` +
            `Thương ${Math.trunc(oa / ob)} là kết quả của phép /.`,
        );
      } else if (!askedSmall && oa < ob) {
        // Điểm dừng: lần đầu a < b (nhiễu: nghĩ máy tự lấy số lớn chia số nhỏ).
        askedSmall = true;
        askNext(
          steps[steps.length - 1],
          `Trong \`ucln\`: \`a = ${oa}\`, \`b = ${ob}\`. Sau một vòng while ` +
            '(`r = a % b; a = b; b = r;`), `a` và `b` bằng mấy?',
          `a = ${f.a}, b = ${f.b}`,
          [
            `a = ${oa}, b = ${ob % oa}`,
            `a = ${ob}, b = ${ob % oa}`,
            `a = ${oa}, b = ${ob}`,
          ],
          0,
          `Vì ${oa} < ${ob} nên ${oa} % ${ob} = ${oa}: r = ${oa}. Rồi a = ${ob}, b = ${oa}, ` +
            'tức vòng này chỉ đổi chỗ a và b, vòng sau mới chia thật.',
        );
      }
    }
    snap(
      [L('while (b != 0)'), L('return a;')],
      `b = 0 nên vòng while dừng. return a trả ${f.a} về cho main. ` +
        `Đó là ước chung lớn nhất của ${p} và ${q}.`,
      { a: 'selected', b: 'muted', r: 'muted' },
      `${f.call} trả về ${f.a}`,
    );
    frame = null;
    return f.a;
  };

  snap(
    L('int x = '),
    `Chương trình bắt đầu ở main. Tạo x = ${X}, y = ${Y}. ` +
      'Hàng main là các biến của main; g và h chưa có giá trị.',
    { x: 'swap', y: 'swap' },
  );

  const gLine = L('int g = ucln(x, y);');
  main.g = runCall(main.x ?? X, main.y ?? Y, gLine);
  snap(
    gLine,
    `Hàng ucln biến mất cùng a, b, r: đó là biến cục bộ, chỉ sống trong hàm. ` +
      `main nhận giá trị trả về: g = ${main.g}. x vẫn là ${X}, y vẫn là ${Y}.`,
    { g: 'swap', x: 'highlight', y: 'highlight' },
  );
  snap(L('cout << "UCLN(" << x'), `In "UCLN(${X}, ${Y}) = ${main.g}".`);

  const hLine = L('int h = ucln(');
  main.h = runCall(P, Q, hLine);
  snap(
    hLine,
    `Lời gọi thứ hai dùng cùng hàm với số khác. main nhận h = ${main.h}. ` +
      'Viết hàm một lần, gọi được nhiều lần.',
    { h: 'swap' },
  );
  snap(L('<< h <<'), `In "UCLN(${P}, ${Q}) = ${main.h}".`);

  // ---------- Tham trị: doiTri(x, y) ----------
  const x0 = main.x ?? X;
  const y0 = main.y ?? Y;
  sw = { call: `doiTri(${x0}, ${y0})`, ref: false, a: x0, b: y0, t: null };
  const s1: SwapFrame = sw;
  snap(
    [L('doiTri(x, y);'), L('void doiTri(int a, int b)')],
    `Gọi doiTri(x, y). Tham số int a, int b là tham trị: máy chép a = ${x0}, ` +
      `b = ${y0} vào hai ô nhớ mới, tách khỏi x và y.`,
    { a: 'swap', b: 'swap' },
  );
  // Điểm dừng: lời gọi tham trị (nhiễu: tưởng a, b là chính x, y).
  askNext(
    steps[steps.length - 1],
    `\`x = ${x0}\`, \`y = ${y0}\`. main gọi \`doiTri(x, y)\`, hàm khai báo ` +
      '`void doiTri(int a, int b)`. a và b là gì?',
    `Hai ô nhớ mới, chép a = ${x0}, b = ${y0}`,
    ['Tên khác của chính x và y', `Hai ô nhớ mới, a = ${y0}, b = ${x0}`],
    1,
    'Không có dấu & nên a, b là tham trị: máy tạo ô nhớ mới và chép giá trị ' +
      'theo đúng thứ tự đối số. Sửa a, b không chạm tới x, y.',
  );
  s1.t = s1.a;
  s1.a = s1.b;
  s1.b = s1.t;
  snap(
    L('// chỉ đổi bản sao'),
    `t = ${s1.t}, a = ${s1.a}, b = ${s1.b}: bản sao đã đổi chỗ. ` +
      `Hàng main không đổi: x = ${main.x}, y = ${main.y}.`,
    { a: 'swap', b: 'swap', t: 'swap', x: 'highlight', y: 'highlight' },
  );
  sw = null;
  snap(
    [L('cout << "Sau doiTri: "')],
    `Hàm xong, bản sao a, b, t biến mất. In "Sau doiTri: ${main.x} ${main.y}": ` +
      'x, y vẫn như cũ, việc đổi chỗ bị mất.',
    { x: 'highlight', y: 'highlight' },
  );

  // ---------- Tham chiếu: hoanDoi(x, y) ----------
  sw = { call: 'hoanDoi(x, y)', ref: true, a: 0, b: 0, t: null };
  const s2: SwapFrame = sw;
  snap(
    [L('hoanDoi(x, y);'), L('void hoanDoi(int &a, int &b)')],
    'Gọi hoanDoi(x, y). Dấu & làm a, b thành tham chiếu: không có ô nhớ mới, ' +
      'a chính là x, b chính là y, chỉ là tên khác.',
    { x: 'compare', y: 'compare' },
  );
  s2.t = main.x;
  snap(
    L('// t = giá trị của x'),
    `t = a, mà a là x, nên t = ${s2.t}. t là biến cục bộ, có ô nhớ riêng.`,
    { t: 'swap', x: 'compare' },
  );
  const oldX = main.x;
  main.x = main.y;
  snap(
    L('// ghi vào x'),
    `a = b nghĩa là x = y. Ô x của main đổi từ ${oldX} thành ${main.x}.`,
    { x: 'swap', y: 'compare' },
  );
  // Điểm dừng: ghi qua tham chiếu (nhiễu: nghĩ chỉ đổi bản sao, nghĩ đã đổi xong).
  askNext(
    steps[steps.length - 1],
    `Trong \`hoanDoi\`: \`t = ${s2.t}\`, x của main là ${oldX}, y là ${main.y}. ` +
      'Lệnh `a = b;` sắp chạy. Sau đó x và y của main bằng mấy?',
    `x = ${main.x}, y = ${main.y}`,
    [`x = ${oldX}, y = ${main.y}`, `x = ${main.y}, y = ${oldX}`, `x = ${oldX}, y = ${oldX}`],
    3,
    'a là tham chiếu tới x, nên a = b ghi thẳng giá trị của y vào ô x. ' +
      'y chưa đổi, lệnh b = t ở dòng sau mới ghi vào y.',
  );
  const oldY = main.y;
  main.y = s2.t;
  snap(
    L('// ghi vào y'),
    `b = t nghĩa là y = ${s2.t}. Ô y của main đổi từ ${oldY} thành ${main.y}.`,
    { y: 'swap', t: 'compare' },
  );
  sw = null;
  snap(
    L('cout << "Sau hoanDoi: "'),
    `Hàm xong, chỉ t biến mất. In "Sau hoanDoi: ${main.x} ${main.y}": x và y ` +
      'đã đổi chỗ thật. Muốn hàm sửa biến của nơi gọi thì dùng tham chiếu &.',
    { x: 'selected', y: 'selected' },
  );
  snap(L('return 0;'), 'main trả về 0, chương trình kết thúc.');
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'functions',
  title: 'Hàm: ngăn xếp lời gọi, tham trị và tham chiếu',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  input,
  codeFor: (data) =>
    makeCode(
      inputInt(data, 'x', SAMPLE_X),
      inputInt(data, 'y', SAMPLE_Y),
      inputInt(data, 'p', SAMPLE_P),
      inputInt(data, 'q', SAMPLE_Q),
    ),
  buildTrace,
};

export default viz;
