import type {
  AlgorithmVisualization,
  BoardCell,
  BoardRow,
  BoardView,
  CellState,
  StructureItem,
  TraceStep,
  VizInputSpec,
  VizInputValues,
} from '../types';
import { EMPTY_GRAPH } from '../types';
import { inputInt } from '../customInput';

const SAMPLE_N = 6;

/** Ô nhập "Dữ liệu của em": cỡ bàn cờ, cũng là số quân hậu. */
const input: VizInputSpec = {
  fields: [
    {
      id: 'n',
      label: 'Số quân hậu n (bàn cờ n × n)',
      kind: 'int',
      default: SAMPLE_N,
      min: 1,
      max: 7,
      rangeWhy:
        'vì với n = 8 máy phải đặt thử hơn 100 lần mới xong, mô phỏng quá dài',
      hint: 'Một số nguyên từ 1 đến 7. Thử n = 2 hoặc n = 3 để xem ca không có lời giải.',
    },
  ],
};

/** Mã C++ với số quân hậu cho trước (mẫu hoặc dữ liệu của em). */
const makeCode = (n: number): string => `// N quân hậu: tìm một cách đặt n hậu không ăn nhau
const int N = 12;
int n = ${n};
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

const code = makeCode(SAMPLE_N);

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
  const n = inputInt(data, 'n', SAMPLE_N);
  const lines = makeCode(n).split('\n');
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

  /** Bước vừa chụp; chỉ trả về khi bước liền trước chưa có câu hỏi. */
  const askable = (): TraceStep | null =>
    steps.length >= 2 && !steps[steps.length - 2].predict ? steps[steps.length - 1] : null;
  // Loại bước vừa chụp và ô vừa gỡ, để nhận ra sự kiện cần hỏi.
  type Kind = 'start' | 'place' | 'remove' | 'dead';
  let lastKind = 'start' as Kind;
  let lastRemoved: [number, number] = [-1, -1];
  // Đọc qua hàm để TypeScript không giữ kiểu đã thu hẹp sau lời gọi đệ quy.
  const kindNow = (): Kind => lastKind;
  const removedNow = (): [number, number] => lastRemoved;
  let askedPlace = false;
  let askedDead = false;
  let askedCascade = false;
  /** Các cột chưa bị khống chế ở hàng r (theo đánh dấu hiện tại). */
  const freeCols = (r: number): number[] =>
    Array.from({ length: n }, (_, c) => c).filter((c) => !attacked(r, c));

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
      const freeNow = freeCols(i);
      const prevKind = kindNow();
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
      lastKind = 'place';
      // Điểm dừng: lần đầu vào hàng mới mà phải bỏ qua ít nhất 2 ô bị khống chế
      // (nhiễu: lấy ô đầu hàng, lấy ô trống thứ hai).
      const stPlace = askable();
      if (!askedPlace && prevKind === 'place' && cut.length >= 2 && stPlace) {
        askedPlace = true;
        const later = freeNow.find((c) => c > j);
        askNext(
          stPlace,
          `Vừa đặt hậu ở hàng ${i - 1}, gọi \`solve(${i})\`. Vòng for thử j từ 0 và ` +
            '`continue` qua ô bị khống chế. Hậu hàng ' +
            `${i} được đặt ở cột nào?`,
          `Cột ${j}`,
          [
            `Cột ${cut[0]}`,
            ...(later !== undefined ? [`Cột ${later}`] : []),
            `Cột ${cut[cut.length - 1]}`,
          ],
          1,
          `Cột ${cut.join(', ')} đã bị cột hoặc đường chéo của hậu phía trên khống chế ` +
            `nên bị bỏ qua. Cột ${j} là ô an toàn đầu tiên tính từ trái.`,
        );
      }
      if (solve(i + 1)) return true;
      // Gỡ hậu ngay sau khi hàng dưới cũng vừa gỡ: quay lui hai tầng liên tiếp.
      const below = removedNow();
      const cascade = kindNow() === 'remove' && below[0] === i + 1;
      const lowFree = freeCols(i + 1).filter((c) => c < below[1]);
      col.pop();
      usedCol[j] = d1[i + j] = d2[i - j + n - 1] = false;
      snap(
        [L('return false;'), L('= false;')],
        `solve(${i + 1}) trả về false: các hàng dưới không đặt tiếp được. ` +
          `Gỡ hậu ở (${i}, ${j}), bỏ đánh dấu cột và hai đường chéo, rồi thử cột tiếp theo.`,
        { i, j },
        { removed: [i, j] },
      );
      lastKind = 'remove';
      lastRemoved = [i, j];
      // Điểm dừng: lần đầu quay lui hai tầng (nhiễu: thử lại từ cột 0, bỏ qua dấu x).
      const stCascade = askable();
      if (!askedCascade && cascade && stCascade) {
        askedCascade = true;
        const wrong: string[] = [];
        if (lowFree.length > 0) wrong.push(`Đặt hậu ở (${i + 1}, ${lowFree[0]})`);
        if (below[1] + 1 < n) wrong.push(`Đặt hậu ở (${i + 1}, ${below[1] + 1})`);
        wrong.push(`Đặt lại hậu ở (${i + 1}, ${below[1]})`);
        askNext(
          stCascade,
          `Vừa gỡ hậu ở (${i + 1}, ${below[1]}). Vòng for của \`solve(${i + 1})\` ` +
            'thử tiếp các cột bên phải. Bước kế tiếp là gì?',
          `Gỡ hậu ở (${i}, ${j})`,
          wrong,
          2,
          `Mọi cột sau ${below[1]} ở hàng ${i + 1} đều bị khống chế nên vòng for hết, ` +
            `solve(${i + 1}) trả về false. Quay lui lên hàng ${i}: gỡ hậu ở (${i}, ${j}).`,
        );
      }
      start = j + 1;
    }
    if (!triedAny) {
      const colFree = Array.from({ length: n }, (_, c) => c).find((c) => !usedCol[c]);
      snap(
        L('return false;'),
        `Hàng ${i}: cả ${n} ô đều bị khống chế, không có cột nào hợp lệ. ` +
          `Nhánh này không đi tiếp được: solve(${i}) trả về false để quay lui lên hàng ${i - 1}.`,
        { i, j: null },
        { deadRow: i },
      );
      lastKind = 'dead';
      // Điểm dừng: lần đầu gặp hàng chết (nhiễu: đặt vào ô chỉ trống cột, nhảy hàng).
      const stDead = askable();
      if (!askedDead && stDead) {
        askedDead = true;
        askNext(
          stDead,
          `Vừa đặt hậu ở hàng ${i - 1} và gọi \`solve(${i})\`. Nhìn hàng ${i} trên ` +
            'bàn cờ. Chuyện gì xảy ra?',
          `solve(${i}) trả về false, quay lui`,
          [
            ...(colFree !== undefined ? [`Đặt hậu ở (${i}, ${colFree})`] : []),
            `Bỏ qua hàng ${i}, gọi solve(${i + 1})`,
          ],
          0,
          `Cả ${n} ô của hàng ${i} đều mang dấu x (bị cột hoặc chéo khống chế) nên ` +
            `vòng for không đặt được hậu nào. Mỗi hàng phải có đúng một hậu nên phải quay lui.`,
        );
      }
    }
    return false;
  };

  const ok = solve(0);
  snap(
    ok ? L('if (i == n) return true;') : L('return false;'),
    ok
      ? `Đã đặt đủ ${n} hậu: col = [${col.join(', ')}]. Chỉ mất ${placements} lần đặt hậu. ` +
          (pruned > 0
            ? `Có ${pruned} lựa chọn bị cắt ngay nhờ mảng đánh dấu cột và chéo, mỗi lần kiểm tra O(1). `
            : '') +
          `Duyệt vét cạn phải xét ${Math.pow(n, n)} cấu hình (mỗi hàng chọn một trong ${n} cột).`
      : `Hàng 0 đã thử hết ${n} cột mà lần nào cũng phải gỡ: solve(0) trả về false. ` +
          `Bàn ${n} × ${n} không có cách đặt ${n} hậu; quay lui đã thử ${placements} lần đặt ` +
          'để khẳng định điều đó. Chỉ n = 2 và n = 3 là không có lời giải.',
    // Không có lời giải thì ngăn xếp chỉ còn solve(0) đang trả về.
    { i: ok ? n : 0, j: null },
  );
  // Điểm dừng: chạm điều kiện dừng i == n (nhiễu: thử hàng không tồn tại, gỡ tiếp).
  const stEnd = askable();
  if (ok && kindNow() === 'place' && stEnd) {
    askNext(
      stEnd,
      `Vừa đặt hậu ở hàng ${n - 1} và gọi \`solve(${n})\`. Chuyện gì xảy ra?`,
      `i == n: trả về true, xong`,
      [`Thử đặt hậu ở hàng ${n}`, `Gỡ hậu hàng ${n - 1} để tìm cách khác`],
      1,
      `Bàn cờ chỉ có hàng 0..${n - 1}. i == ${n} nghĩa là đã đặt đủ ${n} hậu, ` +
        'true được trả ngược lên mọi tầng đệ quy và dừng ngay.',
    );
  }
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'backtracking',
  title: 'Quay lui và nhánh cận',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  input,
  codeFor: (data) => makeCode(inputInt(data, 'n', SAMPLE_N)),
  buildTrace,
};

export default viz;
