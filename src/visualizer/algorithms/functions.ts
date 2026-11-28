import type {
  AlgorithmVisualization,
  BoardCell,
  BoardRow,
  BoardView,
  CellState,
  TraceStep,
} from '../types';
import { EMPTY_GRAPH } from '../types';

const code = `#include <iostream>
using namespace std;

int ucln(int a, int b) {
    while (b != 0) {
        int r = a % b;
        a = b;
        b = r;
    }
    return a;
}

int main() {
    int x = 84, y = 36;
    int g = ucln(x, y);
    cout << "UCLN(" << x << ", " << y << ") = " << g << "\\n";
    int h = ucln(15, 28);
    cout << "UCLN(15, 28) = " << h << "\\n";
    cout << "x = " << x << ", y = " << y << "\\n";
    return 0;
}`;

const X = 84;
const Y = 36;
const P = 15;
const Q = 28;

/** Khung của một lời gọi ucln đang chạy. */
interface Frame {
  call: string;
  a: number;
  b: number;
  r: number | null;
}

function buildTrace(): TraceStep[] {
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };
  const steps: TraceStep[] = [];
  const main: Record<string, number | null> = { x: X, y: Y, g: null, h: null };
  let frame: Frame | null = null;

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
        label: frame.call,
        cells: [
          cell('a', frame.a, mark.a ?? 'window'),
          cell('b', frame.b, mark.b ?? 'window'),
          cell('r', frame.r, mark.r ?? 'window'),
        ],
      });
    }
    rows.push({
      label: 'main',
      cells: ['x', 'y', 'g', 'h'].map((k) =>
        cell(k, main[k], mark[k] ?? (frame ? 'default' : 'sorted')),
      ),
    });
    const board: BoardView = {
      rows,
      caption:
        caption ||
        (frame
          ? `Đang chạy ${frame.call}; main đứng chờ bên dưới`
          : 'Chỉ có main đang chạy'),
    };
    const show = (v: number | null): string => (v === null ? '—' : String(v));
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
        a: frame ? String(frame.a) : '—',
        b: frame ? String(frame.b) : '—',
        r: frame ? show(frame.r) : '—',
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
        [L('while (b != 0)'), L('int r = a % b;'), L('a = b;'), L('b = r;')],
        `Vòng ${round}: b = ${ob} ≠ 0 nên chạy thân while. r = ${oa} % ${ob} = ${f.r}. ` +
          `Rồi a = ${f.a}, b = ${f.b}.` +
          (oa < ob ? ` Vì ${oa} < ${ob} nên vòng này chỉ đổi chỗ a và b.` : ''),
        { a: 'swap', b: 'swap', r: 'swap' },
      );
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
    L('int x = 84, y = 36;'),
    `Chương trình bắt đầu ở main. Tạo x = ${X}, y = ${Y}. ` +
      'Hàng main là các biến của main; g và h chưa có giá trị.',
    { x: 'swap', y: 'swap' },
  );

  const gLine = L('int g = ucln(x, y);');
  main.g = runCall(main.x ?? X, main.y ?? Y, gLine);
  snap(
    gLine,
    `Hàng ucln biến mất cùng a, b, r. main nhận giá trị trả về: g = ${main.g}. ` +
      `x vẫn là ${X}, y vẫn là ${Y}: hàm chỉ sửa bản sao a, b.`,
    { g: 'swap', x: 'highlight', y: 'highlight' },
  );
  snap(
    L('cout << "UCLN(" << x'),
    `In "UCLN(${X}, ${Y}) = ${main.g}".`,
  );

  const hLine = L('int h = ucln(15, 28);');
  main.h = runCall(P, Q, hLine);
  snap(
    hLine,
    `Lời gọi thứ hai dùng cùng hàm với số khác. main nhận h = ${main.h}. ` +
      'Viết hàm một lần, gọi được nhiều lần.',
    { h: 'swap' },
  );
  snap(
    [L('cout << "UCLN(15, 28)'), L('cout << "x = "')],
    `In "UCLN(${P}, ${Q}) = ${main.h}" rồi in "x = ${main.x}, y = ${main.y}". ` +
      'Đây là tham trị: truyền x, y vào hàm không làm x, y đổi.',
    { x: 'highlight', y: 'highlight' },
  );
  snap(L('return 0;'), 'main trả về 0, chương trình kết thúc.');
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'functions',
  title: 'Hàm: ngăn xếp lời gọi, tham trị và giá trị trả về',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  buildTrace,
};

export default viz;
