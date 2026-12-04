/**
 * Kho đề, bài "Biến đổi bảng" (subtask 3): quét theo thứ tự đọc, ô góc bị ép.
 *
 * Bước nhảy so với subtask vét cạn: không tìm kiếm trên các cách chọn hình
 * vuông. Ô đang quét chỉ còn đúng một hình vuông chưa quyết chứa nó, nên lệch
 * thì buộc đảo, khớp thì buộc không đảo.
 */
import type {
  AlgorithmVisualization,
  BoardCell,
  BoardView,
  CellState,
  StructureView,
  TraceStep,
} from '../types';
import { EMPTY_GRAPH } from '../types';

const code = `vector<vector<int>> d(m, vector<int>(n));   // 1 nếu hai bảng khác nhau ở ô này
vector<pair<int, int>> ops;
auto flip = [&](int x, int y) {
    for (int di = 0; di < 2; di++)
        for (int dj = 0; dj < 2; dj++) d[x + di][y + dj] ^= 1;
    ops.push_back({x + 1, y + 1});
};

// quét hàng rồi cột; ô (i, j) chỉ còn sửa được bằng hình vuông (i, j)
for (int i = 0; i + 1 < m; i++)
    for (int j = 0; j + 1 < n; j++)
        if (d[i][j]) flip(i, j);

for (int i = 0; i < m; i++)
    for (int j = 0; j < n; j++)
        if (d[i][j]) { printf("NO"); return 0; }
printf("YES %d", (int)ops.size());
for (auto &p : ops) printf("%d %d", p.first, p.second);`;

/** Bảng lệch thứ nhất (3 × 4): biến đổi được bằng ba thao tác. */
const GRID_YES = [
  [1, 1, 1, 1],
  [1, 0, 0, 1],
  [0, 1, 1, 0],
];
/** Bảng lệch thứ hai (2 × 3): ví dụ 2 của đề, không biến đổi được. */
const GRID_NO = [
  [0, 1, 0],
  [0, 1, 0],
];

type Marks = Record<string, CellState>;
const key = (i: number, j: number): string => `${i},${j}`;
/** Bốn ô của hình vuông có góc trái trên (x, y). */
const square = (x: number, y: number): [number, number][] => [
  [x, y],
  [x, y + 1],
  [x + 1, y],
  [x + 1, y + 1],
];

function buildTrace(): TraceStep[] {
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };
  const LN = {
    d: L('vector<vector<int>> d'),
    flip: [L('d[x + di][y + dj] ^= 1'), L('ops.push_back')],
    scan: [L('// quét hàng rồi cột'), L('if (d[i][j]) flip(i, j)')],
    test: L('if (d[i][j]) flip(i, j)'),
    no: L('printf("NO")'),
    yes: [L('printf("YES %d"'), L('for (auto &p : ops)')],
  };

  const steps: TraceStep[] = [];
  let d: number[][] = [];
  let ops: string[] = [];
  let caption = '';
  /** Ô đã quét qua (đã chốt là khớp). */
  let settled = new Set<string>();

  const board = (marks: Marks): BoardView => ({
    rows: d.map((row, i) => ({
      label: `i=${i}`,
      cells: row.map<BoardCell>((v, j) => ({
        value: String(v),
        state:
          marks[key(i, j)] ?? (v === 1 ? 'highlight' : settled.has(key(i, j)) ? 'sorted' : 'default'),
      })),
    })),
    colLabels: d[0].map((_, j) => `j=${j}`),
    caption,
  });
  const opsView = (fresh: boolean): StructureView[] => [
    {
      kind: 'list',
      title: 'ops (in ra, đánh số từ 1)',
      items: ops.map((label, k) => ({
        label,
        state: fresh && k === ops.length - 1 ? 'new' : 'default',
      })),
    },
  ];
  const push = (
    line: number | number[],
    description: string,
    marks: Marks,
    variables: Record<string, string>,
    fresh = false,
  ): void => {
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures: opsView(fresh),
      variables: { ...variables, 'đã đảo': String(ops.length) },
      board: board(marks),
    });
  };
  const ask = (prompt: string, choices: string[], answer: number, explain: string): void => {
    steps[steps.length - 1].predict = { prompt, choices, answer, explain };
  };
  const load = (grid: number[][], text: string): void => {
    d = grid.map((row) => [...row]);
    ops = [];
    settled = new Set<string>();
    caption = text;
  };
  const doFlip = (x: number, y: number): Marks => {
    const marks: Marks = {};
    for (const [i, j] of square(x, y)) {
      d[i][j] ^= 1;
      marks[key(i, j)] = 'swap';
    }
    ops.push(`${x + 1} ${y + 1}`);
    settled.add(key(x, y));
    return marks;
  };
  const wrongCells = (): number => d.flat().filter((v) => v === 1).length;
  const at = (i: number, j: number): Record<string, string> => ({ i: String(i), j: String(j) });

  // ================= Bảng thứ nhất: biến đổi được =================
  load(
    GRID_YES,
    'Bảng d: số 1 là ô lệch (hai bảng khác màu), số 0 là ô khớp. Ô đã chốt (xem chú ' +
      'giải) không còn hình vuông nào đụng tới.',
  );
  push(
    LN.d,
    'Bảng d ghi 1 ở ô mà bảng hiện tại khác bảng đích (ô lệch). Mỗi thao tác đảo cả 4 ô ' +
      'của một hình vuông 2 × 2. Cần đưa mọi ô của d về 0.',
    {},
    {},
  );
  {
    const marks: Marks = {};
    for (const [i, j] of square(0, 0)) marks[key(i, j)] = 'window';
    marks[key(0, 0)] = 'active';
    push(
      LN.scan,
      'Ô góc d[0][0] chỉ nằm trong đúng một hình vuông, góc (0, 0). Ô này lệch nên buộc ' +
        'phải đảo hình vuông đó, không có lựa chọn nào khác.',
      marks,
      at(0, 0),
    );
  }
  push(
    LN.flip,
    'Đảo hình vuông góc (0, 0): bốn ô đổi giữa 0 và 1, ghi thao tác 1 1 vì đề đánh số ' +
      'từ 1. Ô (0, 0) đã khớp và không hình vuông nào về sau chứa nó.',
    doFlip(0, 0),
    at(0, 0),
    true,
  );

  settled.add(key(0, 1));
  push(
    LN.test,
    'd[0][1] = 0. Hình vuông góc (0, 0) đã quyết xong, chỉ còn góc (0, 1) đổi được ô ' +
      'này. Ô đang khớp nên buộc không đảo.',
    { [key(0, 1)]: 'active' },
    at(0, 1),
  );
  ask(
    'Ô (0, 1) đang khớp (`d[0][1]` = 0). Có nên đảo hình vuông góc (0, 1) không?',
    [
      'Có, để sửa luôn ô (0, 2) đang lệch',
      'Không, vì đảo thì ô (0, 1) lệch lại và không còn hình vuông nào sửa được nó',
      'Tùy ý, cách nào cũng ra đáp án',
    ],
    1,
    'Ô (0, 1) chỉ nằm trong hai hình vuông, góc (0, 0) và góc (0, 1). Góc (0, 0) đã ' +
      'quyết xong, nên đảo góc (0, 1) sẽ làm ô này lệch mãi. Ô (0, 2) để góc (0, 2) lo.',
  );

  push(
    [LN.test, ...LN.flip],
    'd[0][2] = 1 và chỉ còn hình vuông góc (0, 2) sửa được nó: buộc đảo, ghi thao tác ' +
      '1 3. Hàng 0 hết lệch, hai ô bên dưới ở hàng 1 đổi theo.',
    doFlip(0, 2),
    at(0, 2),
    true,
  );
  // Cột cuối của hàng 0 không có góc riêng nhưng mọi hình vuông chứa nó đã quyết.
  settled.add(key(0, 3));

  settled.add(key(1, 0));
  push(
    LN.test,
    'Sang hàng 1. d[1][0] = 0: hình vuông góc (0, 0) ở hàng trên đã quyết, chỉ còn góc ' +
      '(1, 0) chứa ô này. Ô khớp nên không đảo.',
    { [key(1, 0)]: 'active' },
    at(1, 0),
  );

  {
    const before = wrongCells();
    const marks = doFlip(1, 1);
    push(
      [LN.test, ...LN.flip],
      'd[1][1] = 1. Ba hình vuông khác chứa ô này, góc (0, 0), (0, 1) và (1, 0), đều đã ' +
        'quyết, nên buộc đảo góc (1, 1) và ghi thao tác 2 2. Cả bảng về 0.',
      marks,
      at(1, 1),
      true,
    );
    const after = wrongCells();
    ask(
      `\`d[1][1]\` = 1 và bảng đang có ${before} ô lệch. Sau khi đảo hình vuông góc ` +
        '(1, 1), bảng còn bao nhiêu ô lệch?',
      [String(before / 2), String(before), String(after)],
      2,
      `Bốn ô của hình vuông góc (1, 1) đúng là ${before} ô đang lệch, nên đảo xong cả ` +
        `bốn cùng khớp và bảng còn ${after} ô lệch.`,
    );
  }

  settled.add(key(1, 2));
  push(
    LN.test,
    'd[1][2] = 0: không đảo. Đã quét hết các góc. Hàng cuối và cột cuối không có góc ' +
      'trái trên riêng, nên chỉ còn cách kiểm lại cả bảng.',
    { [key(1, 2)]: 'active' },
    at(1, 2),
  );
  {
    const marks: Marks = {};
    d.forEach((row, i) => row.forEach((_, j) => (marks[key(i, j)] = 'sorted')));
    push(
      LN.yes,
      `Kiểm cả bảng: không còn ô lệch. In YES với ${ops.length} thao tác ${ops.join(', ')}. ` +
        'Lựa chọn nào cũng bị ép nên đây là tập hình vuông duy nhất.',
      marks,
      {},
    );
  }

  // ================= Bảng thứ hai: không biến đổi được =================
  load(
    GRID_NO,
    'Ví dụ 2 của đề (2 × 3): hiện tại là BWB, WBW và đích là BBB, WWW, nên lúc đầu chỉ ' +
      'lệch ở cột giữa.',
  );
  settled.add(key(0, 0));
  push(
    LN.test,
    'Bảng thứ hai là ví dụ 2 của đề, chỉ lệch ở cột giữa. d[0][0] = 0 nên buộc không ' +
      'đảo hình vuông góc (0, 0).',
    { [key(0, 0)]: 'active' },
    at(0, 0),
  );
  push(
    [LN.test, ...LN.flip],
    'd[0][1] = 1: buộc đảo hình vuông góc (0, 1), ghi thao tác 1 2. Cột giữa hết lệch ' +
      'nhưng cả hai ô ở cột cuối thành lệch.',
    doFlip(0, 1),
    at(0, 1),
    true,
  );
  {
    const left = wrongCells();
    push(
      LN.no,
      `Còn ${left} ô lệch ở cột cuối mà không còn hình vuông nào chưa quyết để sửa. ` +
        'Quét xong vẫn còn ô lệch nên in NO: không có dãy thao tác nào.',
      {},
      {},
    );
    ask(
      `Đã quét hết các góc, còn ${left} ô lệch ở cột cuối. Chương trình in gì?`,
      ['YES với 1 thao tác', 'YES với 2 thao tác, đảo thêm góc (0, 1) lần nữa', 'NO'],
      2,
      'Mỗi lựa chọn lúc quét đều bị ép, nên tập hình vuông tìm được là khả năng duy ' +
        'nhất. Nó không đưa được bảng về 0, vậy không có cách nào và chương trình in NO.',
    );
  }

  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'exam-board-corner',
  title: 'Biến đổi bảng: quét theo thứ tự đọc, ô góc bị ép',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  buildTrace,
};

export default viz;
