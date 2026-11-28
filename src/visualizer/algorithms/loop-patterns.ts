import type {
  AlgorithmVisualization,
  BoardRow,
  BoardView,
  CellState,
  TraceStep,
} from '../types';
import { EMPTY_GRAPH } from '../types';

const code = `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;                    // gõ: 5
    int cnt = 0;                 // đếm số chẵn
    long long sum = 0;           // tổng
    long long mn = 0;            // nhỏ nhất
    for (int i = 0; i < n; i++) {
        long long a;
        cin >> a;                // gõ: 3 -1 4 8 -6
        sum += a;
        if (a % 2 == 0) cnt++;
        if (i == 0 || a < mn) mn = a;
    }
    cout << cnt << " " << sum << " " << mn << "\\n";
    return 0;
}`;

/** Dãy vào, đọc dần từng số; không lưu vào mảng. */
const INPUT = [3, -1, 4, 8, -6];

function buildTrace(): TraceStep[] {
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };
  const N = INPUT.length;
  const steps: TraceStep[] = [];
  let n: number | null = null;
  let cnt = 0;
  let sum = 0;
  let mn = 0;
  let i = -1; // -1: chưa vào vòng lặp; N: đã thoát
  let a: number | null = null;
  // Lịch sử giá trị sau mỗi vòng, để học sinh so sánh các vòng
  const hist: Record<'cnt' | 'sum' | 'mn', (string | null)[]> = {
    cnt: Array.from({ length: N }, () => null),
    sum: Array.from({ length: N }, () => null),
    mn: Array.from({ length: N }, () => null),
  };

  const snap = (
    line: number | number[],
    description: string,
    mark: 'cnt' | 'sum' | 'mn' | 'read' | 'none' = 'none',
  ): void => {
    const inRow: BoardRow = {
      label: 'dãy vào',
      cells: INPUT.map((v, k) => {
        let state: CellState = 'default';
        if (k < i) state = 'sorted';
        if (k === i) state = a === null ? 'default' : 'active';
        if (k === i && mark === 'read') state = 'swap';
        return { value: k <= i ? String(v) : '?', state };
      }),
      pointers: i >= 0 && i < N ? [{ index: i, label: 'i' }] : [],
    };
    const histRow = (key: 'cnt' | 'sum' | 'mn'): BoardRow => ({
      label: key,
      cells: hist[key].map((v, k) => ({
        value: v === null ? '' : v,
        state: (v === null
          ? 'default'
          : k === i && mark === key
            ? 'swap'
            : k === i
              ? 'active'
              : 'sorted') as CellState,
      })),
    });
    const board: BoardView = {
      rows: [inRow, histRow('cnt'), histRow('sum'), histRow('mn')],
      colLabels: INPUT.map((_, k) => `i = ${k}`),
      caption:
        `cnt = ${cnt} · sum = ${sum} · mn = ${i >= 0 ? mn : 'chưa có'}` +
        (a !== null && i >= 0 && i < N ? ` · a = ${a}` : ''),
    };
    const variables: Record<string, string> = {
      n: n === null ? '?' : String(n),
      i: i >= 0 && i < N ? String(i) : '—',
      a: a === null || i >= N ? '—' : String(a),
      cnt: String(cnt),
      sum: String(sum),
      mn: i >= 0 ? String(mn) : '—',
    };
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures: [],
      variables,
      board: JSON.parse(JSON.stringify(board)) as BoardView,
    });
  };

  n = N;
  snap(
    L('cin >> n;'),
    `Đọc n = ${n}: sẽ có ${n} số theo sau. Ta không cất cả dãy vào mảng mà đọc số nào ` +
      'xử lý số đó ngay.',
  );
  snap(
    [L('int cnt = 0;'), L('long long sum = 0;'), L('long long mn = 0;')],
    'Chuẩn bị ba biến: cnt = 0 vì chưa đếm được số chẵn nào, sum = 0 vì chưa cộng gì. ' +
      'mn tạm để 0, nó sẽ được gán bằng số đầu tiên.',
  );

  for (i = 0; i < N; i++) {
    a = INPUT[i];
    snap(
      L('cin >> a;'),
      `Vòng i = ${i}: i < ${N} đúng nên vào thân vòng. cin đọc số tiếp theo của dãy: a = ${a}.`,
      'read',
    );
    const oldSum = sum;
    sum += a;
    hist.sum[i] = String(sum);
    snap(
      L('sum += a;'),
      `Cộng dồn: sum = ${oldSum} + ${a < 0 ? `(${a})` : a} = ${sum}.`,
      'sum',
    );
    const even = a % 2 === 0;
    if (even) cnt++;
    hist.cnt[i] = String(cnt);
    snap(
      L('if (a % 2 == 0)'),
      even
        ? `${a} % 2 = 0 nên ${a} là số chẵn, cnt tăng lên ${cnt}.`
        : `${a} % 2 = ${a % 2} ≠ 0 nên ${a} là số lẻ, cnt giữ nguyên ${cnt}.`,
      'cnt',
    );
    const oldMn = mn;
    let msg: string;
    if (i === 0) {
      mn = a;
      msg = `i == 0 nên đây là số đầu tiên: gán mn = ${a} làm mốc để so sánh.`;
    } else if (a < mn) {
      mn = a;
      msg = `${a} < ${oldMn} nên tìm được số nhỏ hơn: mn đổi thành ${a}.`;
    } else {
      msg = `${a} ≥ ${oldMn} nên mn giữ nguyên ${mn}.`;
    }
    hist.mn[i] = String(mn);
    snap(L('if (i == 0 || a < mn)'), msg, 'mn');
  }

  snap(
    L('for (int i = 0'),
    `i tăng lên ${N}, điều kiện i < ${N} sai nên thoát vòng for. Mỗi số chỉ được đọc ` +
      'đúng một lần mà ba việc đếm, cộng, tìm min đều xong.',
  );
  snap(
    L('cout << cnt'),
    `In ra: ${cnt} ${sum} ${mn}. Có ${cnt} số chẵn (${INPUT.filter((v) => v % 2 === 0).join(', ')}), tổng là ${sum}, ` +
      `số nhỏ nhất là ${mn}.`,
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'loop-patterns',
  title: 'Mẫu vòng lặp: đếm, tổng, nhỏ nhất',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  buildTrace,
};

export default viz;
