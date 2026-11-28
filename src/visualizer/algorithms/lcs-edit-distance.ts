import type {
  AlgorithmVisualization,
  BoardRow,
  BoardView,
  CellState,
  StructureView,
  TraceStep,
} from '../types';
import { EMPTY_GRAPH } from '../types';

const code = `string a, b;   // a = "BDCABA" (hàng), b = "ABCBDAB" (cột)
int dp[N][N];   // dp[i][j] = LCS của a[0..i-1] và b[0..j-1]

int lcs() {
    int n = a.size(), m = b.size();
    for (int i = 0; i <= n; i++) dp[i][0] = 0;
    for (int j = 0; j <= m; j++) dp[0][j] = 0;
    for (int i = 1; i <= n; i++)
        for (int j = 1; j <= m; j++) {
            if (a[i - 1] == b[j - 1])
                dp[i][j] = dp[i - 1][j - 1] + 1;
            else
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1]);
        }
    return dp[n][m];
}

string traceBack() {
    int i = a.size(), j = b.size();
    string res;
    while (i > 0 && j > 0) {
        if (a[i - 1] == b[j - 1]) {
            res += a[i - 1];
            i--, j--;
        } else if (dp[i - 1][j] >= dp[i][j - 1]) i--;
        else j--;
    }
    reverse(res.begin(), res.end());
    return res;
}
// Khoảng cách sửa xâu: dp[i][0] = i, dp[0][j] = j; khớp thì lấy dp[i-1][j-1],
// không khớp thì 1 + min(dp[i-1][j-1], dp[i-1][j], dp[i][j-1]) (thay, xóa, thêm).`;

const SA = 'BDCABA';
const SB = 'ABCBDAB';

function buildTrace(): TraceStep[] {
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };

  const n = SA.length;
  const m = SB.length;
  // -1: ô chưa tính
  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    new Array<number>(m + 1).fill(-1),
  );
  const steps: TraceStep[] = [];
  let mark: Record<string, CellState> = {};
  let res: string[] = [];
  const key = (i: number, j: number): string => `${i},${j}`;

  const board = (): BoardView => {
    const rows: BoardRow[] = [];
    for (let i = 0; i <= n; i++) {
      rows.push({
        label: i === 0 ? '∅' : SA[i - 1],
        cells: dp[i].map((v, j) => ({
          value: v < 0 ? '' : String(v),
          state: mark[key(i, j)] ?? 'default',
        })),
      });
    }
    return {
      rows,
      colLabels: ['∅', ...SB.split('')],
      caption: `Hàng: a = "${SA}", cột: b = "${SB}"; ô (i, j) là dp[i][j]`,
    };
  };

  const structs = (): StructureView[] =>
    res.length === 0
      ? []
      : [
          {
            kind: 'array',
            title: 'res (đang ghép ngược)',
            items: res.map((c, k) => ({
              label: String(k),
              value: c,
              state: k === res.length - 1 ? 'new' : 'default',
            })),
          },
        ];

  const snap = (
    line: number | number[],
    description: string,
    variables: Record<string, string>,
  ): void => {
    steps.push({
      line: Array.isArray(line) ? [...line] : line,
      description,
      nodes: {},
      edges: {},
      structures: structs(),
      variables: { ...variables },
      board: board(),
    });
  };

  // ---- Khởi tạo hàng 0 và cột 0 ----
  for (let i = 0; i <= n; i++) dp[i][0] = 0;
  for (let j = 0; j <= m; j++) dp[0][j] = 0;
  mark = {};
  for (let i = 0; i <= n; i++) mark[key(i, 0)] = 'swap';
  for (let j = 0; j <= m; j++) mark[key(0, j)] = 'swap';
  snap(
    [L('dp[i][0] = 0'), L('dp[0][j] = 0')],
    `So "${SA}" (${n} ký tự) với "${SB}" (${m} ký tự). Hàng 0 và cột 0 bằng 0, ` +
      'vì xâu rỗng không có ký tự chung nào với xâu khác. Mô phỏng này chỉ chạy LCS; ' +
      'khoảng cách sửa xâu điền cùng kiểu bảng, chỉ khác công thức ở hai dòng chú thích cuối code.',
    { n: String(n), m: String(m) },
  );

  // ---- Điền bảng theo từng hàng ----
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const ca = SA[i - 1];
      const cb = SB[j - 1];
      mark = {};
      let desc: string;
      let line: number;
      if (ca === cb) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
        mark[key(i - 1, j - 1)] = 'highlight';
        line = L('dp[i][j] = dp[i - 1][j - 1] + 1');
        desc =
          `i = ${i}, j = ${j}: a[${i - 1}] = '${ca}' trùng b[${j - 1}] = '${cb}', nên ghép ` +
          `cặp này vào LCS của hai tiền tố ngắn hơn ở ô chéo. Vậy dp[${i}][${j}] = ` +
          `dp[${i - 1}][${j - 1}] + 1 = ${dp[i][j]}.`;
      } else {
        const up = dp[i - 1][j];
        const left = dp[i][j - 1];
        dp[i][j] = Math.max(up, left);
        mark[key(i - 1, j)] = 'compare';
        mark[key(i, j - 1)] = 'compare';
        line = L('max(dp[i - 1][j], dp[i][j - 1])');
        desc =
          `i = ${i}, j = ${j}: '${ca}' ≠ '${cb}' nên hai ký tự cuối không cùng nằm trong ` +
          `LCS. Bỏ bớt một trong hai rồi lấy số lớn hơn giữa ô trên (${up}) và ô trái ` +
          `(${left}), được ${dp[i][j]}.`;
      }
      mark[key(i, j)] = ca === cb ? 'selected' : 'swap';
      snap(line, desc, {
        i: String(i),
        j: String(j),
        'a[i-1]': ca,
        'b[j-1]': cb,
        'dp[i][j]': String(dp[i][j]),
      });
    }
  }

  // ---- Kết quả độ dài ----
  mark = { [key(n, m)]: 'highlight' };
  snap(
    L('return dp[n][m]'),
    `Bảng đã đầy. Ô góc dưới phải dp[${n}][${m}] = ${dp[n][m]} là độ dài LCS của hai xâu.`,
    { 'dp[n][m]': String(dp[n][m]) },
  );

  // ---- Truy vết ngược ----
  const path: Record<string, CellState> = {};
  let i = n;
  let j = m;
  res = [];
  const showPath = (cur: string): void => {
    mark = { ...path };
    mark[cur] = 'active';
  };
  showPath(key(i, j));
  snap(
    L('int i = a.size(), j = b.size();'),
    `Truy vết từ ô (${n}, ${m}) ngược về góc trên trái, mỗi bước đi theo đúng ô đã ` +
      'sinh ra giá trị hiện tại.',
    { i: String(i), j: String(j), res: '""' },
  );
  while (i > 0 && j > 0) {
    const ca = SA[i - 1];
    const cb = SB[j - 1];
    const fromI = i;
    const fromJ = j;
    let desc: string;
    let line: number;
    if (ca === cb) {
      path[key(i, j)] = 'selected';
      res.push(ca);
      i--;
      j--;
      line = L('res += a[i - 1]');
      desc =
        `Ô (${fromI}, ${fromJ}): '${ca}' = '${cb}' nên ký tự '${ca}' thuộc LCS. Thêm vào res ` +
        `và đi chéo lên (${i}, ${j}).`;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      path[key(i, j)] = 'window';
      line = L('dp[i - 1][j] >= dp[i][j - 1]');
      desc =
        `Ô (${fromI}, ${fromJ}): '${ca}' ≠ '${cb}'. Giá trị ${dp[i][j]} lấy từ ô trên vì ` +
        `dp[${i - 1}][${j}] = ${dp[i - 1][j]} ≥ ô trái ${dp[i][j - 1]}, nên bỏ '${ca}' (i--).`;
      i--;
    } else {
      path[key(i, j)] = 'window';
      line = L('else j--;');
      desc =
        `Ô (${fromI}, ${fromJ}): '${ca}' ≠ '${cb}'. Ô trái dp[${i}][${j - 1}] = ` +
        `${dp[i][j - 1]} lớn hơn ô trên ${dp[i - 1][j]}, nên bỏ '${cb}' (j--).`;
      j--;
    }
    showPath(key(i, j));
    snap(line, desc, {
      i: String(i),
      j: String(j),
      res: `"${res.join('')}"`,
    });
  }
  const ans = [...res].reverse().join('');
  mark = { ...path };
  snap(
    L('reverse(res.begin()'),
    `Chạm biên (i = ${i}, j = ${j}) nên dừng. res được ghép từ cuối về đầu ("${res.join('')}"), ` +
      `đảo ngược lại được LCS là "${ans}", dài ${ans.length}, đúng bằng dp[${n}][${m}]. Các ô ` +
      'được chọn trên đường đi là chỗ hai ký tự khớp nhau.',
    { res: `"${ans}"`, 'dp[n][m]': String(dp[n][m]) },
  );
  return steps;
}

const lcsEditDistance: AlgorithmVisualization = {
  id: 'lcs-edit-distance',
  title: 'Xâu con chung dài nhất: chỉ minh hoạ LCS',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  buildTrace,
};

export default lcsEditDistance;
