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

int main() {
    int a[3][4] = {{3, 1, 4, 1},
                   {5, 9, 2, 6},
                   {5, 3, 5, 8}};
    int best = -1, hangMax = -1;    // mọi ô đều >= 0
    for (int i = 0; i < 3; i++) {
        int tong = 0;               // tổng của hàng i
        for (int j = 0; j < 4; j++) {
            tong += a[i][j];
        }
        cout << "Hang " << i << ": " << tong << "\\n";
        if (tong > best) {
            best = tong;
            hangMax = i;
        }
    }
    cout << "Hang lon nhat: " << hangMax << "\\n";
    return 0;
}`;

const A: number[][] = [
  [3, 1, 4, 1],
  [5, 9, 2, 6],
  [5, 3, 5, 8],
];
const N = 3;
const M = 4;

function buildTrace(): TraceStep[] {
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };
  const steps: TraceStep[] = [];
  // Trạng thái chương trình: -1 nghĩa là biến chưa tồn tại.
  let i = -1;
  let j = -1;
  let tong: number | null = null;
  let best = -1;
  let hangMax = -1;
  // rowSum[k]: tổng hàng k đã tính xong (null nếu chưa).
  const rowSum: (number | null)[] = [null, null, null];
  // Các dòng chương trình đã in; printed = số dòng vừa in ở bước hiện tại.
  const screen: string[] = [];
  let printed = 0;

  const snap = (
    line: number | number[],
    description: string,
    justAdded = false,
  ): void => {
    const fresh = printed;
    printed = 0;
    const rows: BoardRow[] = A.map((row, r) => {
      const done = rowSum[r] !== null && r !== i;
      const cells = row.map((v, c): BoardCell => {
        let state: CellState = 'default';
        if (done) state = 'sorted';
        if (r === i && c < j) state = 'window';
        if (r === i && c === j) state = justAdded ? 'active' : 'compare';
        return { value: String(v), state };
      });
      let sumText = '';
      let sumState: CellState = 'default';
      if (r === i && tong !== null) {
        sumText = String(tong);
        sumState = justAdded ? 'swap' : 'window';
      }
      if (rowSum[r] !== null) {
        sumText = String(rowSum[r]);
        sumState = r === hangMax ? 'selected' : 'sorted';
      }
      cells.push({ value: sumText, state: sumState });
      const pointers =
        r === i && j >= 0 && j < M ? [{ index: j, label: 'j' }] : [];
      return { label: `a[${r}]`, cells, pointers };
    });
    const board: BoardView = {
      rows,
      colLabels: ['cột 0', 'cột 1', 'cột 2', 'cột 3', 'tổng'],
      caption:
        i < 0
          ? `Bảng a có ${N} hàng, ${M} cột · best = ${best}`
          : `i = ${i}${j >= 0 ? ` · j = ${j}` : ''} · tong = ${tong ?? '—'}` +
            ` · best = ${best} · hangMax = ${hangMax}`,
    };
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures: [
        {
          kind: 'list',
          title: 'Màn hình',
          items: screen.map((text, k) => ({
            label: text,
            state: k >= screen.length - fresh ? 'new' : 'default',
          })),
        },
      ],
      variables: {
        i: i >= 0 ? String(i) : '—',
        j: j >= 0 ? String(j) : '—',
        tong: tong === null ? '—' : String(tong),
        best: String(best),
        hangMax: String(hangMax),
      },
      board: JSON.parse(JSON.stringify(board)) as BoardView,
    });
  };

  const print = (text: string): void => {
    screen.push(text);
    printed++;
  };

  snap(
    [L('int a[3][4]'), L('int best = -1')],
    `Bảng a có ${N} hàng và ${M} cột, đánh số từ 0. Ô ở hàng i, cột j là a[i][j], ` +
      `ví dụ a[1][1] = ${A[1][1]}. Đặt best = -1 vì mọi ô đều ≥ 0, ` +
      'nên tổng hàng nào cũng lớn hơn -1.',
  );

  for (i = 0; i < N; i++) {
    tong = 0;
    j = -1;
    snap(
      [L('for (int i = 0;'), L('int tong = 0;')],
      `Vòng ngoài: i = ${i}, xét hàng ${i}. Tạo tong = 0 để cộng dồn hàng này. ` +
        'Mỗi hàng có biến tong mới, nên tổng hàng trước không lẫn vào.',
    );
    for (j = 0; j < M; j++) {
      const old = tong;
      tong += A[i][j];
      snap(
        [L('for (int j = 0;'), L('tong += a[i][j];')],
        `Vòng trong: j = ${j}. Cộng a[${i}][${j}] = ${A[i][j]}: ` +
          `tong = ${old} + ${A[i][j]} = ${tong}.` +
          (j === M - 1 ? ` Đây là cột cuối của hàng ${i}.` : ''),
        true,
      );
    }
    rowSum[i] = tong;
    const t = tong;
    print(`Hang ${i}: ${t}`);
    if (t > best) {
      const old = best;
      snap(
        [L('cout << "Hang "'), L('if (tong > best)')],
        `j = ${M}, điều kiện j < ${M} sai nên vòng trong dừng. In "Hang ${i}: ${t}". ` +
          `So sánh ${t} > ${old}: đúng, hàng ${i} lớn hơn mọi hàng trước.`,
      );
      best = t;
      hangMax = i;
      snap(
        [L('best = tong;'), L('hangMax = i;')],
        `Cập nhật best = ${best} và hangMax = ${hangMax}. ` +
          `Ô tổng của hàng ${i} được tô màu chọn.`,
      );
    } else {
      snap(
        [L('cout << "Hang "'), L('if (tong > best)')],
        `j = ${M}, vòng trong dừng. In "Hang ${i}: ${t}". So sánh ${t} > ${best}: ` +
          `sai, nên best và hangMax giữ nguyên là ${best} và ${hangMax}.`,
      );
    }
  }
  j = -1;
  tong = null;
  snap(
    L('for (int i = 0;'),
    `i++ làm i = ${N}. Điều kiện i < ${N} sai nên vòng ngoài dừng. ` +
      `Hai vòng lồng nhau đã thăm đủ ${N} × ${M} = ${N * M} ô.`,
  );
  i = -1;
  print(`Hang lon nhat: ${hangMax}`);
  snap(
    [L('cout << "Hang lon nhat: "'), L('return 0;')],
    `In "Hang lon nhat: ${hangMax}". Tổng ba hàng là ${rowSum.join(', ')}, ` +
      `lớn nhất là ${best} ở hàng ${hangMax}.`,
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'arrays-2d',
  title: 'Mảng hai chiều: tổng từng hàng và hàng lớn nhất',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  buildTrace,
};

export default viz;
