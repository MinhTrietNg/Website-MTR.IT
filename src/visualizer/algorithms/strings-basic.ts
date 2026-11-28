import type {
  AlgorithmVisualization,
  BoardView,
  CellState,
  TraceStep,
} from '../types';
import { EMPTY_GRAPH } from '../types';

const code = `#include <iostream>
#include <string>
using namespace std;

int main() {
    string s = "Hoc Sinh Gioi";
    int dem = 0;                       // số chữ hoa
    for (int i = 0; i < (int)s.size(); i++) {
        if (s[i] >= 'A' && s[i] <= 'Z') {
            dem++;
        } else if (s[i] >= 'a' && s[i] <= 'z') {
            s[i] = s[i] - ('a' - 'A');  // đổi sang chữ hoa
        }
    }
    cout << "So chu hoa: " << dem << "\\n";
    cout << s << "\\n";
    return 0;
}`;

const S0 = 'Hoc Sinh Gioi';
const DIFF = 'a'.charCodeAt(0) - 'A'.charCodeAt(0);

const isUpper = (c: string): boolean => c >= 'A' && c <= 'Z';
const isLower = (c: string): boolean => c >= 'a' && c <= 'z';
const show = (c: string): string => (c === ' ' ? '␣' : c);

function buildTrace(): TraceStep[] {
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };
  const steps: TraceStep[] = [];
  const n = S0.length;
  const s = S0.split('');
  let i = -1;
  let dem = 0;
  // Sau vòng for, biến i không còn tồn tại.
  let ended = false;

  const snap = (
    line: number | number[],
    description: string,
    cur: CellState = 'active',
  ): void => {
    const stateAt = (k: number): CellState => {
      if (k === i) return cur;
      if (i >= 0 && k < i) return isUpper(S0[k]) ? 'selected' : 'sorted';
      return 'default';
    };
    const board: BoardView = {
      rows: [
        {
          label: 's',
          cells: s.map((c, k) => ({ value: show(c), state: stateAt(k) })),
          pointers: i >= 0 && i < n ? [{ index: i, label: 'i' }] : [],
        },
        {
          label: 'mã',
          // Luôn hiện mã của mọi ký tự; ô đang xét nổi bật, ô khác làm mờ.
          cells: s.map((c, k) => ({
            value: String(c.charCodeAt(0)),
            state: (k === i ? cur : i >= 0 && i < n ? 'muted' : 'default') as CellState,
          })),
        },
      ],
      colLabels: s.map((_, k) => String(k)),
      caption:
        `s.size() = ${n} · dem = ${dem}` +
        (i >= 0 && i < n ? ` · i = ${i} · s[i] = '${s[i]}'` : ''),
    };
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures: [],
      variables: {
        's.size()': String(n),
        i: i >= 0 && !ended ? String(i) : '—',
        's[i]': i >= 0 && i < n ? `'${s[i]}'` : '—',
        dem: String(dem),
      },
      board: JSON.parse(JSON.stringify(board)) as BoardView,
    });
  };

  snap(
    [L('string s = '), L('int dem = 0;')],
    `Xâu s = "${S0}" có s.size() = ${n} ký tự, kể cả 2 dấu cách. ` +
      `Chỉ số chạy từ 0 đến ${n - 1}. Biến dem = 0 để đếm chữ hoa. ` +
      `Hàng "mã" là số máy dùng để lưu mỗi ký tự, ví dụ '${S0[0]}' có mã ` +
      `${S0.charCodeAt(0)}.`,
    'default',
  );

  for (i = 0; i < n; i++) {
    const c = s[i];
    const code0 = c.charCodeAt(0);
    if (isUpper(c)) {
      dem++;
      snap(
        [L('for (int i = 0;'), L("if (s[i] >= 'A'"), L('dem++;')],
        `i = ${i}: s[${i}] = '${c}', mã ${code0}. Mã nằm trong đoạn 65..90 ` +
          `nên '${c}' là chữ hoa. dem tăng lên ${dem}.`,
        'highlight',
      );
    } else if (isLower(c)) {
      const up = String.fromCharCode(code0 - DIFF);
      snap(
        [L('for (int i = 0;'), L("} else if (s[i] >= 'a'")],
        `i = ${i}: s[${i}] = '${c}', mã ${code0}. Không phải chữ hoa, ` +
          'nhưng nằm trong đoạn 97..122 nên là chữ thường.',
        'compare',
      );
      s[i] = up;
      snap(
        L("s[i] = s[i] - ('a' - 'A');"),
        `'a' - 'A' = 97 - 65 = ${DIFF}. Lấy ${code0} - ${DIFF} = ${code0 - DIFF}, ` +
          `là mã của '${up}'. Vậy s[${i}] đổi từ '${c}' thành '${up}'.`,
        'swap',
      );
    } else {
      snap(
        [L('for (int i = 0;'), L("if (s[i] >= 'A'"), L("} else if (s[i] >= 'a'")],
        `i = ${i}: s[${i}] là dấu cách, mã ${code0}. Không phải chữ hoa, cũng ` +
          'không phải chữ thường, nên cả hai if đều sai và bỏ qua.',
        'compare',
      );
    }
  }
  snap(
    L('for (int i = 0;'),
    `i++ làm i = ${n}. Điều kiện i < s.size() là ${n} < ${n}: sai, vòng for dừng. ` +
      'Không được đọc s[13], vì ô đó nằm ngoài xâu.',
  );
  ended = true;
  snap(
    [L('cout << "So chu hoa: "'), L('cout << s <<')],
    `In "So chu hoa: ${dem}" (đó là H, S, G). Dòng sau in "${s.join('')}". ` +
      'Chữ hoa đếm từ xâu ban đầu, trước khi đổi.',
    'default',
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'strings-basic',
  title: 'Xâu: đếm chữ hoa và đổi chữ thường thành chữ hoa',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  buildTrace,
};

export default viz;
