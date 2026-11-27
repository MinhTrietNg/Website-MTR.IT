import type {
  AlgorithmVisualization,
  BoardView,
  CellState,
  TraceStep,
} from '../types';
import { EMPTY_GRAPH } from '../types';

const code = `#include <iostream>
using namespace std;

int main() {
    int n = 10;
    int a[10] = {4, 9, 2, 9, 5, 11, 3, 11, 7, 6};
    int best = a[0];     // giá trị lớn nhất tạm thời
    int pos = 0;         // vị trí (chỉ số) của best
    for (int i = 1; i < n; i++) {
        if (a[i] > best) {
            best = a[i];
            pos = i;
        }
    }
    cout << "Lon nhat: " << best << " tai vi tri " << pos << "\\n";
    return 0;
}`;

const A = [4, 9, 2, 9, 5, 11, 3, 11, 7, 6];

function buildTrace(): TraceStep[] {
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };
  const steps: TraceStep[] = [];
  const n = A.length;
  let i = -1;
  let best: number | null = null;
  let pos = -1;
  const bestHist: (number | null)[] = A.map(() => null);

  const snap = (
    line: number | number[],
    description: string,
    iState: CellState = 'compare',
    bestMark = false,
  ): void => {
    const pointers = [];
    if (i >= 0 && i < n) pointers.push({ index: i, label: 'i' });
    if (pos >= 0) pointers.push({ index: pos, label: 'pos' });
    const cells = A.map((v, k) => {
      let state: CellState = 'default';
      if (best !== null && k < i) state = 'window';
      if (k === pos) state = 'selected';
      if (k === i) state = k === pos && bestMark ? 'swap' : iState;
      return { value: String(v), state };
    });
    const board: BoardView = {
      rows: [
        { label: 'a', cells, pointers },
        {
          label: 'best',
          cells: bestHist.map((v, k) => ({
            value: v === null ? '' : String(v),
            state: (v === null
              ? 'default'
              : k === i && bestMark
                ? 'swap'
                : 'sorted') as CellState,
          })),
        },
      ],
      colLabels: A.map((_, k) => String(k)),
      caption:
        best === null
          ? `Mảng a có n = ${n} phần tử, chỉ số từ 0 đến ${n - 1}`
          : `best = ${best} · pos = ${pos}${i >= 0 && i < n ? ` · i = ${i}` : ''}`,
    };
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures: [],
      variables: {
        n: String(n),
        i: i >= 0 ? String(i) : '-',
        best: best === null ? '-' : String(best),
        pos: pos >= 0 ? String(pos) : '-',
      },
      board: JSON.parse(JSON.stringify(board)) as BoardView,
    });
  };

  snap(
    [L('int n = 10;'), L('int a[10]')],
    `Khai báo mảng a gồm ${n} số. Chỉ số bắt đầu từ 0, không phải từ 1: a[0] = ${A[0]}, ` +
      `a[1] = ${A[1]}, …, a[${n - 1}] = ${A[n - 1]}. Hàng số phía trên là chỉ số.`,
    'default',
  );
  best = A[0];
  pos = 0;
  bestHist[0] = best;
  snap(
    [L('int best = a[0];'), L('int pos = 0;')],
    `Tạm coi phần tử đầu tiên là lớn nhất: best = a[0] = ${best}, pos = 0. ` +
      'Không đặt best = 0, vì nếu mảng toàn số âm thì đáp án sẽ sai.',
    'default',
  );
  for (i = 1; i < n; i++) {
    const v = A[i];
    if (v > best) {
      const old = best;
      snap(
        [L('for (int i = 1;'), L('if (a[i] > best)')],
        `i = ${i}: so sánh a[${i}] = ${v} với best = ${old}. ${v} > ${old} là ĐÚNG ` +
          'nên vào trong if.',
      );
      best = v;
      pos = i;
      bestHist[i] = best;
      snap(
        [L('best = a[i];'), L('pos = i;')],
        `Cập nhật best = ${best} và pos = ${pos}. Trong các ô từ 0 đến ${i}, ` +
          `${best} là số lớn nhất.`,
        'swap',
        true,
      );
    } else {
      bestHist[i] = best;
      snap(
        [L('for (int i = 1;'), L('if (a[i] > best)')],
        `i = ${i}: so sánh a[${i}] = ${v} với best = ${best}. ` +
          (v === best
            ? `${v} > ${best} là SAI vì hai số bằng nhau. Code dùng dấu > chứ không ` +
              `phải >=, nên pos giữ vị trí xuất hiện đầu tiên là ${pos}.`
            : `${v} > ${best} là SAI nên bỏ qua; best và pos giữ nguyên.`),
      );
    }
  }
  snap(
    L('for (int i = 1;'),
    `i++ làm i = ${n}. Kiểm i < n: ${n} < ${n} là SAI nên vòng for dừng. ` +
      `Đã xét đủ ${n - 1} ô từ a[1] đến a[${n - 1}].`,
    'default',
  );
  snap(
    [L('cout << "Lon nhat: "'), L('return 0;')],
    `In ra "Lon nhat: ${best} tai vi tri ${pos}". Số ${best} có ở ô ${pos} và ô 7. ` +
      `Chương trình in vị trí đầu tiên là ${pos}, vì chỉ cập nhật khi gặp số lớn hơn hẳn best.`,
    'default',
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'arrays',
  title: 'Mảng: tìm giá trị lớn nhất và vị trí',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  buildTrace,
};

export default viz;
