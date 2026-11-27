import type {
  AlgorithmVisualization,
  BoardCell,
  BoardView,
  CellState,
  TraceStep,
} from '../types';
import { EMPTY_GRAPH } from '../types';

const code = `const int N = 1005;
int n, m, a[N][N];
long long P[N][N];  // P[i][j] = tổng các ô (1,1)..(i,j); hàng 0, cột 0 bằng 0

// Một chiều: pre[i] = pre[i - 1] + a[i]; tổng [l, r] = pre[r] - pre[l - 1]

void build() {
    for (int i = 1; i <= n; i++) {
        for (int j = 1; j <= m; j++) {
            P[i][j] = a[i][j]
                    + P[i - 1][j]        // phần phía trên
                    + P[i][j - 1]        // phần bên trái
                    - P[i - 1][j - 1];   // phần chung bị cộng hai lần
        }
    }
}

// Tổng hình chữ nhật từ góc (x1, y1) đến góc (x2, y2), O(1)
long long query(int x1, int y1, int x2, int y2) {
    long long s = P[x2][y2];       // cả hình (1,1)..(x2,y2)
    s -= P[x1 - 1][y2];            // bỏ dải phía trên hàng x1
    s -= P[x2][y1 - 1];            // bỏ dải bên trái cột y1
    s += P[x1 - 1][y1 - 1];        // góc trên trái bị trừ hai lần
    return s;
}`;

/** Lưới 6x6 (đánh số từ 1 khi tính toán). */
const GRID = [
  [3, 1, 4, 1, 5, 9],
  [2, 6, 5, 3, 5, 8],
  [9, 7, 9, 3, 2, 3],
  [8, 4, 6, 2, 6, 4],
  [3, 3, 8, 3, 2, 7],
  [9, 5, 0, 2, 8, 8],
];
const N = 6;
/** Truy vấn: [x1, y1, x2, y2]. Truy vấn 2 chạm biên hàng 0. */
const QUERIES: [number, number, number, number][] = [
  [2, 2, 4, 5],
  [1, 3, 6, 4],
];

function buildTrace(): TraceStep[] {
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };
  const a = (i: number, j: number): number => GRID[i - 1][j - 1];
  // P có hàng 0 và cột 0 bằng 0
  const P: number[][] = Array.from({ length: N + 1 }, () =>
    new Array<number>(N + 1).fill(0),
  );
  const done: boolean[][] = Array.from({ length: N + 1 }, () =>
    new Array<boolean>(N + 1).fill(false),
  );
  const steps: TraceStep[] = [];
  const key = (i: number, j: number): string => `${i},${j}`;

  const board = (
    aSt: Record<string, CellState>,
    pSt: Record<string, CellState>,
  ): BoardView => {
    const rows = [];
    for (let i = 1; i <= N; i++) {
      const cells: BoardCell[] = [];
      for (let j = 1; j <= N; j++) {
        cells.push({ value: String(a(i, j)), state: aSt[key(i, j)] ?? 'default' });
      }
      for (let j = 1; j <= N; j++) {
        const ok = done[i][j];
        cells.push({
          value: ok ? String(P[i][j]) : '·',
          state: pSt[key(i, j)] ?? (ok ? 'default' : 'muted'),
        });
      }
      rows.push({ label: `i=${i}`, cells });
    }
    const colLabels: string[] = [];
    for (let j = 1; j <= N; j++) colLabels.push(`a·${j}`);
    for (let j = 1; j <= N; j++) colLabels.push(`P·${j}`);
    return {
      rows,
      colLabels,
      caption:
        'Sáu cột trái là lưới a[i][j], sáu cột phải là bảng P[i][j]. ' +
        'Hàng 0 và cột 0 của P bằng 0 nên không vẽ.',
    };
  };

  const snap = (
    line: number | number[],
    description: string,
    aSt: Record<string, CellState>,
    pSt: Record<string, CellState>,
    variables: Record<string, string>,
  ): void => {
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures: [],
      variables,
      board: board(aSt, pSt),
    });
  };

  const formula = [
    L('P[i][j] = a[i][j]'),
    L('+ P[i - 1][j]'),
    L('+ P[i][j - 1]'),
    L('- P[i - 1][j - 1]'),
  ];

  snap(
    L('long long P[N][N];'),
    'Lưới a có 6 × 6 ô. Để trả lời nhanh nhiều truy vấn tổng trên một hình chữ nhật, ' +
      'ta tính trước P[i][j] là tổng mọi ô từ góc (1, 1) đến góc (i, j). Hàng 0 và cột 0 ' +
      'của P bằng 0 để công thức không phải xét riêng ô ở biên.',
    {},
    {},
    {},
  );

  // Xây P: hai hàng đầu chi tiết từng ô, các hàng sau mỗi bước một hàng
  for (let i = 1; i <= N; i++) {
    for (let j = 1; j <= N; j++) {
      P[i][j] = a(i, j) + P[i - 1][j] + P[i][j - 1] - P[i - 1][j - 1];
      done[i][j] = true;
      if (i > 2) continue;
      const aSt: Record<string, CellState> = { [key(i, j)]: 'active' };
      const pSt: Record<string, CellState> = { [key(i, j)]: 'swap' };
      if (i > 1) pSt[key(i - 1, j)] = 'compare';
      if (j > 1) pSt[key(i, j - 1)] = 'compare';
      if (i > 1 && j > 1) pSt[key(i - 1, j - 1)] = 'highlight';
      const up = P[i - 1][j];
      const left = P[i][j - 1];
      const diag = P[i - 1][j - 1];
      const calc =
        `P[${i}][${j}] = ${a(i, j)} + ${up} + ${left} - ${diag} = ${P[i][j]}`;
      let why: string;
      if (i === 1 && j === 1) {
        why = 'Ô đầu tiên: P[0][1], P[1][0], P[0][0] đều bằng 0 nên P[1][1] = a[1][1].';
      } else if (i === 1) {
        why =
          'Ở hàng 1, phần phía trên (hàng 0) bằng 0 nên công thức chỉ còn cộng dồn một ' +
          `chiều. Lấy tổng bên trái P[1][${j - 1}] = ${left} cộng thêm a[1][${j}].`;
      } else if (j === 1) {
        why =
          'Ở cột 1, phần bên trái (cột 0) bằng 0 nên chỉ cần lấy tổng phía trên ' +
          `P[1][1] = ${up} cộng thêm a[2][1].`;
      } else if (j === 2) {
        why =
          `P[1][2] (phía trên) và P[2][1] (bên trái) cùng chứa ô (1, 1), nên ô đó bị ` +
          `cộng hai lần. Phải trừ P[1][1] = ${diag} một lần.`;
      } else {
        why =
          `Cộng phía trên P[1][${j}] và bên trái P[2][${j - 1}], trừ phần chung ` +
          `P[1][${j - 1}] bị đếm hai lần.`;
      }
      snap(formula, `${why} ${calc}.`, aSt, pSt, {
        i: String(i),
        j: String(j),
        'P[i][j]': String(P[i][j]),
      });
    }
    if (i > 2) {
      const aSt: Record<string, CellState> = {};
      const pSt: Record<string, CellState> = {};
      for (let j = 1; j <= N; j++) {
        aSt[key(i, j)] = 'active';
        pSt[key(i, j)] = 'swap';
      }
      const vals = P[i].slice(1).join(', ');
      snap(
        formula,
        `Tính tương tự từng ô của hàng ${i}, mỗi ô mất O(1): P[${i}][1..6] = ${vals}. ` +
          `Ô cuối P[${i}][6] = ${P[i][N]} là tổng của cả ${i} hàng đầu.`,
        aSt,
        pSt,
        { i: String(i), j: '1..6' },
      );
    }
  }

  let total = 0;
  for (const row of GRID) for (const v of row) total += v;
  if (total !== P[N][N]) throw new Error('P[n][m] sai');
  const allA: Record<string, CellState> = {};
  for (let i = 1; i <= N; i++) {
    for (let j = 1; j <= N; j++) allA[key(i, j)] = 'window';
  }
  snap(
    L('void build()'),
    `Xong bảng P sau 36 bước, mỗi bước O(1). Kiểm tra: P[6][6] = ${P[N][N]} đúng bằng ` +
      'tổng cả lưới. Từ giờ mỗi truy vấn hình chữ nhật chỉ cần 4 ô của P.',
    allA,
    { [key(N, N)]: 'selected' },
    {},
  );

  // Trả lời truy vấn bằng bao hàm – loại trừ
  QUERIES.forEach(([x1, y1, x2, y2], qi) => {
    const inRect = (i: number, j: number): boolean =>
      i >= x1 && i <= x2 && j >= y1 && j <= y2;
    // cov[i][j]: số lần ô (i,j) đang được tính trong s
    const cov: number[][] = Array.from({ length: N + 1 }, () =>
      new Array<number>(N + 1).fill(0),
    );
    const addRegion = (r: number, c: number, sign: number): void => {
      for (let i = 1; i <= r; i++) for (let j = 1; j <= c; j++) cov[i][j] += sign;
    };
    const covState = (): Record<string, CellState> => {
      const st: Record<string, CellState> = {};
      for (let i = 1; i <= N; i++) {
        for (let j = 1; j <= N; j++) {
          const c = cov[i][j];
          if (c === 1) st[key(i, j)] = inRect(i, j) ? 'selected' : 'window';
          else if (c < 0) st[key(i, j)] = 'highlight';
          else if (inRect(i, j)) st[key(i, j)] = 'compare';
        }
      }
      return st;
    };
    const used: [number, number][] = [];
    const pState = (cur: [number, number] | null): Record<string, CellState> => {
      const st: Record<string, CellState> = {};
      for (const [r, c] of used) if (r > 0 && c > 0) st[key(r, c)] = 'compare';
      if (cur && cur[0] > 0 && cur[1] > 0) st[key(cur[0], cur[1])] = 'active';
      return st;
    };
    const cells = (x2 - x1 + 1) * (y2 - y1 + 1);
    // Khoảng chỉ số trong lời mô tả: "1" hoặc "1 đến 4".
    const span = (lo: number, hi: number): string => (lo === hi ? `${lo}` : `${lo} đến ${hi}`);
    let direct = 0;
    for (let i = x1; i <= x2; i++) for (let j = y1; j <= y2; j++) direct += a(i, j);
    const vars = (s: string): Record<string, string> => ({
      x1: String(x1),
      y1: String(y1),
      x2: String(x2),
      y2: String(y2),
      s,
    });
    const rectA: Record<string, CellState> = {};
    for (let i = x1; i <= x2; i++) {
      for (let j = y1; j <= y2; j++) rectA[key(i, j)] = 'compare';
    }
    snap(
      L('long long query('),
      `Truy vấn ${qi + 1}: tổng hình chữ nhật từ hàng ${x1} đến ${x2}, từ cột ${y1} đến ${y2} ` +
        `(${cells} ô được đánh dấu). Cộng trực tiếp tốn ${cells} phép cộng, còn dùng P chỉ ` +
        'cần cộng trừ 4 ô.',
      rectA,
      {},
      vars('–'),
    );

    let s = P[x2][y2];
    addRegion(x2, y2, 1);
    used.push([x2, y2]);
    snap(
      L('long long s = P[x2][y2];'),
      `s = P[${x2}][${y2}] = ${s} là tổng cả hình từ (1, 1) đến (${x2}, ${y2}). Ngoài ` +
        'các ô cần tính, s còn chứa phần thừa phía trên và bên trái, cần bỏ đi.',
      covState(),
      pState([x2, y2]),
      vars(String(s)),
    );

    const top = P[x1 - 1][y2];
    s -= top;
    addRegion(x1 - 1, y2, -1);
    used.push([x1 - 1, y2]);
    snap(
      L('s -= P[x1 - 1][y2];'),
      x1 - 1 === 0
        ? `x1 - 1 = 0 nên P[0][${y2}] = 0, vì không có dải nào phía trên hàng 1. Giá trị s ` +
            `giữ nguyên ${s}. Nhờ hàng 0 toàn số 0 nên không cần if riêng cho biên.`
        : `Trừ dải phía trên (hàng ${span(1, x1 - 1)}, cột ${span(1, y2)}): ` +
            `s = ${s + top} - P[${x1 - 1}][${y2}] (${top}) = ${s}.`,
      covState(),
      pState([x1 - 1, y2]),
      vars(String(s)),
    );

    const left = P[x2][y1 - 1];
    s -= left;
    addRegion(x2, y1 - 1, -1);
    used.push([x2, y1 - 1]);
    const twice = x1 > 1 && y1 > 1;
    snap(
      L('s -= P[x2][y1 - 1];'),
      `Trừ dải bên trái (hàng ${span(1, x2)}, cột ${span(1, y1 - 1)}): ` +
        `s = ${s + left} - P[${x2}][${y1 - 1}] (${left}) = ${s}.` +
        (twice
          ? (x1 - 1 === 1 && y1 - 1 === 1
              ? ' Ô (1, 1)'
              : ` Góc từ (1, 1) đến (${x1 - 1}, ${y1 - 1})`) +
            ' nằm trong cả hai dải nên vừa bị trừ hai lần.'
          : ''),
      covState(),
      pState([x2, y1 - 1]),
      vars(String(s)),
    );

    const corner = P[x1 - 1][y1 - 1];
    s += corner;
    addRegion(x1 - 1, y1 - 1, 1);
    used.push([x1 - 1, y1 - 1]);
    snap(
      L('s += P[x1 - 1][y1 - 1];'),
      twice
        ? `Cộng lại góc bị trừ hai lần: s = ${s - corner} + P[${x1 - 1}][${y1 - 1}] ` +
            `(${corner}) = ${s}. Giờ chỉ còn đúng các ô trong hình chữ nhật.`
        : `P[${x1 - 1}][${y1 - 1}] = 0 vì ô này nằm ở hàng 0 hoặc cột 0, tức không có ` +
            `góc nào bị trừ hai lần. Giá trị s vẫn là ${s}.`,
      covState(),
      pState(null),
      vars(String(s)),
    );

    if (s !== direct) throw new Error(`truy vấn ${qi + 1} sai`);
    snap(
      L('return s;'),
      `Kết quả truy vấn ${qi + 1} là ${s}. Cộng trực tiếp ${cells} ô cũng được ` +
        `${direct}.` +
        (qi === QUERIES.length - 1
          ? ' Tiền xử lý tốn O(n × m) một lần, sau đó mỗi truy vấn chỉ mất O(1) nhờ công ' +
            'thức P[x2][y2] - P[x1 - 1][y2] - P[x2][y1 - 1] + P[x1 - 1][y1 - 1].'
          : ''),
      covState(),
      pState(null),
      vars(String(s)),
    );
  });

  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'prefix-sums',
  title: 'Mảng cộng dồn (prefix sum) một và hai chiều',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  buildTrace,
};

export default viz;
