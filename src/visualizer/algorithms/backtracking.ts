import type {
  AlgorithmVisualization,
  BoardCell,
  BoardRow,
  BoardView,
  CellState,
  StructureItem,
  TraceStep,
} from '../types';
import { EMPTY_GRAPH } from '../types';

const code = `// N quân hậu: tìm một cách đặt n hậu không ăn nhau
const int N = 12;
int n = 6;
int col[N];                       // col[i] = cột của hậu ở hàng i
bool usedCol[N], d1[2 * N], d2[2 * N];

bool solve(int i) {
    if (i == n) return true;      // đã đặt đủ n hậu
    for (int j = 0; j < n; j++) {
        // cắt nhánh: cột hoặc đường chéo đã bị khống chế
        if (usedCol[j] || d1[i + j] || d2[i - j + n - 1]) continue;
        col[i] = j;               // thử đặt hậu tại (i, j)
        usedCol[j] = d1[i + j] = d2[i - j + n - 1] = true;
        if (solve(i + 1)) return true;
        // nhánh con thất bại: gỡ đánh dấu
        usedCol[j] = d1[i + j] = d2[i - j + n - 1] = false;
    }
    return false;                 // không còn cột nào: quay lui
}

int main() {
    if (solve(0))
        for (int i = 0; i < n; i++) printf("%d ", col[i]);
}`;

const n = 6;

function buildTrace(): TraceStep[] {
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };
  const steps: TraceStep[] = [];
  const col: number[] = []; // hậu đã đặt, col.length = số hàng đã xong
  const usedCol: boolean[] = Array<boolean>(n).fill(false);
  const d1: boolean[] = Array<boolean>(2 * n).fill(false);
  const d2: boolean[] = Array<boolean>(2 * n).fill(false);
  let placements = 0;
  let pruned = 0;

  const attacked = (i: number, j: number): boolean =>
    usedCol[j] || d1[i + j] || d2[i - j + n - 1];

  interface Marks {
    active?: [number, number];
    removed?: [number, number];
    prunedIn?: { row: number; upTo: number };
    deadRow?: number;
  }

  // Chụp bàn cờ: Q = hậu, x = ô bị khống chế
  const snap = (
    line: number | number[],
    description: string,
    cur: { i: number; j: number | null },
    m: Marks = {},
  ): void => {
    const rows: BoardRow[] = [];
    for (let r = 0; r < n; r++) {
      const cells: BoardCell[] = [];
      for (let c = 0; c < n; c++) {
        let value = '';
        let state: CellState = 'default';
        if (r < col.length && col[r] === c) {
          value = 'Q';
          state = 'selected';
        } else if (r >= col.length && attacked(r, c)) {
          value = 'x';
          state = 'muted';
        }
        // ô vừa bị cắt nhánh ở hàng đang đặt (khống chế bởi các hậu phía trên)
        const p = m.prunedIn;
        if (p && p.row === r && c < p.upTo && c !== col[r] && attacked(r, c)) {
          value = 'x';
          state = 'compare';
        }
        if (m.deadRow === r) state = 'compare';
        if (m.active && m.active[0] === r && m.active[1] === c) state = 'active';
        if (m.removed && m.removed[0] === r && m.removed[1] === c) state = 'highlight';
        cells.push({ value, state });
      }
      const row: BoardRow = { label: `hàng ${r}`, cells };
      if (cur.j !== null && r === cur.i) row.pointers = [{ index: cur.j, label: 'j' }];
      rows.push(row);
    }
    const board: BoardView = {
      rows,
      colLabels: Array.from({ length: n }, (_, k) => String(k)),
      caption: `Q: hậu đã đặt · x: ô bị khống chế (cột/chéo) · đã đặt ${col.length}/${n} hậu`,
    };
    const frames: StructureItem[] = [];
    for (let k = 0; k <= Math.min(cur.i, n - 1); k++) {
      frames.push({
        label: `solve(${k})`,
        value: k < col.length ? `j=${col[k]}` : 'đang xét',
        state: k === cur.i ? 'active' : 'default',
      });
    }
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures: [{ kind: 'stack', title: 'Ngăn xếp đệ quy', items: frames }],
      variables: {
        i: String(cur.i),
        j: cur.j === null ? '-' : String(cur.j),
        'số lần đặt': String(placements),
        'nhánh bị cắt': String(pruned),
      },
      board: JSON.parse(JSON.stringify(board)) as BoardView,
    });
  };

  snap(
    L('bool solve(int i)'),
    `Bàn cờ ${n} × ${n} còn trống. Gọi solve(0). Mỗi hàng đặt đúng một hậu; ` +
      'ở hàng i, ta thử các cột j từ trái sang phải.',
    { i: 0, j: null },
  );

  // Hàng i: trả về true nếu đặt đủ; ghi bước tại mỗi thao tác đặt/gỡ
  const solve = (i: number): boolean => {
    if (i === n) return true;
    let start = 0;
    let triedAny = false;
    for (let j = 0; j < n; j++) {
      if (attacked(i, j)) {
        pruned++;
        continue;
      }
      // các cột start..j-1 bị cắt nhánh vì đã bị khống chế
      const cut: number[] = [];
      for (let c = start; c < j; c++) if (attacked(i, c)) cut.push(c);
      col.push(j);
      usedCol[j] = d1[i + j] = d2[i - j + n - 1] = true;
      placements++;
      triedAny = true;
      snap(
        [L('col[i] = j;'), L('= true;')],
        (cut.length > 0
          ? `Hàng ${i}: cột ${cut.join(', ')} bị các hậu ở hàng trên khống chế nên cắt nhánh ngay. `
          : `Hàng ${i}: `) +
          `Ô (${i}, ${j}) an toàn. Đặt hậu, đánh dấu cột ${j}, ` +
          `chéo i + j = ${i + j} và chéo i - j = ${i - j}.` +
          (i + 1 < n ? ` Gọi solve(${i + 1}).` : ''),
        { i, j },
        { active: [i, j], prunedIn: { row: i, upTo: j } },
      );
      if (solve(i + 1)) return true;
      col.pop();
      usedCol[j] = d1[i + j] = d2[i - j + n - 1] = false;
      snap(
        [L('return false;'), L('= false;')],
        `solve(${i + 1}) trả về false: các hàng dưới không đặt tiếp được. ` +
          `Gỡ hậu ở (${i}, ${j}), bỏ đánh dấu cột và hai đường chéo, rồi thử cột tiếp theo.`,
        { i, j },
        { removed: [i, j] },
      );
      start = j + 1;
    }
    if (!triedAny) {
      snap(
        L('return false;'),
        `Hàng ${i}: cả ${n} ô đều bị khống chế, không có cột nào hợp lệ. ` +
          `Nhánh này không đi tiếp được: solve(${i}) trả về false để quay lui lên hàng ${i - 1}.`,
        { i, j: null },
        { deadRow: i },
      );
    }
    return false;
  };

  const ok = solve(0);
  snap(
    L('if (i == n) return true;'),
    ok
      ? `Đã đặt đủ ${n} hậu: col = [${col.join(', ')}]. Chỉ mất ${placements} lần đặt hậu. ` +
          `Có ${pruned} lựa chọn bị cắt ngay nhờ mảng đánh dấu cột và chéo, mỗi lần kiểm tra O(1). ` +
          `Duyệt vét cạn phải xét ${Math.pow(n, n)} cấu hình (mỗi hàng chọn một trong ${n} cột).`
      : `Không tìm được cách đặt ${n} hậu.`,
    { i: n, j: null },
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'backtracking',
  title: 'Quay lui và nhánh cận',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  buildTrace,
};

export default viz;
