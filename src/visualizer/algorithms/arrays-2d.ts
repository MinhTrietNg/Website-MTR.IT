import type {
  AlgorithmVisualization,
  BoardCell,
  BoardRow,
  BoardView,
  CellState,
  TraceStep,
} from '../types';
import type { VizInputSpec, VizInputValues } from '../types';
import { EMPTY_GRAPH } from '../types';
import { inputTuples } from '../customInput';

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

const SAMPLE_A: number[][] = [
  [3, 1, 4, 1],
  [5, 9, 2, 6],
  [5, 3, 5, 8],
];
const N = 3;
const M = 4;

/** Ô nhập "Dữ liệu của em": bảng 3 hàng 4 cột, đúng cỡ khai báo trong code. */
const input: VizInputSpec = {
  fields: [
    {
      id: 'a',
      label: `Bảng a (${N} hàng, mỗi hàng ${M} số)`,
      kind: 'int-tuples',
      size: M,
      noun: 'hàng',
      default: SAMPLE_A,
      min: 0,
      max: 99,
      rangeWhy: 'vì code đặt best = -1 nên chỉ đúng khi mọi ô ≥ 0, và ô bảng vừa hai chữ số',
      minLength: N,
      maxLength: N,
      lengthWhy: `vì code khai báo int a[${N}][${M}]`,
      hint: `Mỗi dòng một hàng của bảng: ${M} số từ 0 đến 99, cách nhau bằng dấu cách.`,
    },
  ],
};

/** Khung code khi chạy với dữ liệu của em: ba dòng khởi tạo in đúng bảng đã nhập. */
function codeFor(data: VizInputValues): string {
  const a = inputTuples(data, 'a', M, SAMPLE_A);
  const out = code.split('\n');
  // Thay theo từng dòng (không thay theo nội dung) để hàng em nhập trùng một
  // hàng mẫu cũng không bị thay nhầm chỗ.
  const first = out.findIndex((l) => l.includes('int a['));
  a.forEach((row, r) => {
    out[first + r] = out[first + r].replace(/\{[\d, ]+\}/, `{${row.join(', ')}}`);
  });
  return out.join('\n');
}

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
  const A = inputTuples(data, 'a', M, SAMPLE_A);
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

  /** Bước vừa chụp; chỉ trả về khi bước liền trước chưa có câu hỏi. */
  const askable = (): TraceStep | null =>
    steps.length >= 2 && !steps[steps.length - 2].predict ? steps[steps.length - 1] : null;
  let askedReset = false;
  let askedIndex = false;
  let askedKeep = false;

  for (i = 0; i < N; i++) {
    const prevTong = tong;
    tong = 0;
    j = -1;
    snap(
      [L('for (int i = 0;'), L('int tong = 0;')],
      `Vòng ngoài: i = ${i}, xét hàng ${i}. Tạo tong = 0 để cộng dồn hàng này. ` +
        'Mỗi hàng có biến tong mới, nên tổng hàng trước không lẫn vào.',
    );
    // Điểm dừng: lần đầu sang hàng mới (nhiễu: cộng tiếp từ tổng hàng trước).
    const stRow = askable();
    if (!askedReset && i > 0 && prevTong !== null && prevTong !== 0 && stRow) {
      askedReset = true;
      askNext(
        stRow,
        `Hàng ${i - 1} vừa xong với \`tong = ${prevTong}\`. Vòng ngoài sang ` +
          `\`i = ${i}\` và chạy lại từ đầu thân vòng. Lúc này \`tong\` bằng mấy?`,
        String(tong),
        [String(prevTong), String(prevTong + A[i][0])],
        2,
        'Lệnh int tong = 0 nằm trong thân vòng ngoài nên chạy lại ở mỗi hàng, ' +
          'tạo tong mới bằng 0. Tổng hàng trước không bị cộng dồn sang.',
      );
    }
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
      // Điểm dừng: lần đầu ô a[i][j], a[j][i], a[i][j-1] khác nhau từng đôi
      // (nhiễu: nhầm hàng với cột, quên tăng j).
      const stCell = askable();
      if (
        !askedIndex &&
        i > 0 &&
        j > 0 &&
        j < N &&
        new Set([A[i][j], A[j][i], A[i][j - 1]]).size === 3 &&
        stCell
      ) {
        askedIndex = true;
        askNext(
          stCell,
          `\`i = ${i}\`, \`tong = ${old}\`, \`j\` vừa tăng lên ${j}. ` +
            'Sau `tong += a[i][j];` thì `tong` bằng mấy?',
          String(tong),
          [String(old + A[j][i]), String(old + A[i][j - 1])],
          0,
          `a[i][j] là ô hàng ${i}, cột ${j}: a[${i}][${j}] = ${A[i][j]}, nên ` +
            `tong = ${old} + ${A[i][j]} = ${tong}. a[${j}][${i}] = ${A[j][i]} là ô khác.`,
        );
      }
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
      // Điểm dừng: lần đầu so sánh sai (nhiễu: lấy hàng cuối, lấy tổng thay chỉ số).
      const stKeep = askable();
      if (!askedKeep && stKeep) {
        askedKeep = true;
        askNext(
          stKeep,
          `Hàng ${i} cộng xong, \`tong = ${t}\`; đang có \`best = ${best}\`, ` +
            `\`hangMax = ${hangMax}\`. Sau \`if (tong > best) {...}\` thì ` +
            '`hangMax` bằng mấy?',
          String(hangMax),
          [String(i), String(t)],
          1,
          `${t} > ${best} sai nên khối lệnh trong if không chạy: hangMax giữ ` +
            `${hangMax}. Hàng cuối chưa chắc là hàng lớn nhất.`,
        );
      }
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
  input,
  codeFor,
  buildTrace,
};

export default viz;
