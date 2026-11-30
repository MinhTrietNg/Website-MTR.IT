import type {
  AlgorithmVisualization,
  BoardView,
  CellState,
  TraceStep,
  VizInputSpec,
  VizInputValues,
} from '../types';
import { EMPTY_GRAPH } from '../types';
import { inputList } from '../customInput';

/** Ô nhập "Dữ liệu của em": mảng cần tìm số lớn nhất. */
const input: VizInputSpec = {
  fields: [
    {
      id: 'a',
      label: 'Mảng a',
      kind: 'int-list',
      default: [4, 9, 2, 9, 5, 11, 3, 11, 7, 6],
      min: -99,
      max: 99,
      minLength: 2,
      maxLength: 12,
      hint: '2 đến 12 số từ -99 đến 99, cách nhau bằng dấu cách hoặc dấu phẩy.',
    },
  ],
};

/** Mã C++ với mảng cho trước (dữ liệu mẫu hoặc dữ liệu của em). */
const makeCode = (arr: readonly number[]): string => `#include <iostream>
using namespace std;

int main() {
    int n = ${arr.length};
    int a[${arr.length}] = {${arr.join(', ')}};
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

const SAMPLE_A = [4, 9, 2, 9, 5, 11, 3, 11, 7, 6];
const code = makeCode(SAMPLE_A);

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
  const A = inputList(data, 'a', SAMPLE_A);
  const lines = makeCode(A).split('\n');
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
    [L('int n = '), L('int a[')],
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
  // Điểm dừng ở bước so sánh: chỉ hỏi ở lần đầu gặp ca bằng nhau (a[i] == best).
  let askedTie = false;
  // Số lần vào if; hỏi hai lệnh gán ở lần cập nhật thứ hai (lần đầu là i = 1).
  let updates = 0;
  const askCompare = (v: number, b: number, p: number): void => {
    if (v !== b || askedTie) return;
    askedTie = true;
    const yes = `Đúng: vào if, best = ${v}, pos = ${i}`;
    const no = `Sai: bỏ qua, giữ best = ${b}, pos = ${p}`;
    askNext(
      steps[steps.length - 1],
      `Xét \`i = ${i}\`: \`a[${i}] = ${v}\`, đang có \`best = ${b}\`. ` +
        'Điều kiện `a[i] > best` cho kết quả gì?',
      v > b ? yes : no,
      [v > b ? no : yes],
      i,
      v === b
        ? `Hai số bằng nhau nên ${v} > ${b} là sai. Code dùng > chứ không phải >=, ` +
            `nên pos giữ vị trí xuất hiện đầu tiên.`
        : v > b
          ? `${v} lớn hơn hẳn ${b} nên vào if và cập nhật cả best lẫn pos.`
          : `${v} nhỏ hơn ${b} nên bỏ qua, best và pos giữ nguyên.`,
    );
  };
  for (i = 1; i < n; i++) {
    const v = A[i];
    if (v > best) {
      const old = best;
      const oldPos = pos;
      snap(
        [L('for (int i = 1;'), L('if (a[i] > best)')],
        `i = ${i}: so sánh a[${i}] = ${v} với best = ${old}. ${v} > ${old} là ĐÚNG ` +
          'nên vào trong if.',
      );
      // Điểm dừng: ô đầu tiên vòng for đem so (nhiễu: so lại a[0] với chính nó).
      if (i === 1) {
        askNext(
          steps[steps.length - 1],
          `Đang có \`best = a[0] = ${old}\`. Vòng \`for\` bắt đầu: lần so sánh ` +
            '`a[i] > best` đầu tiên dùng ô nào?',
          `a[1] = ${A[1]}`,
          [`a[0] = ${A[0]}`, `a[${n - 1}] = ${A[n - 1]}`],
          1,
          'Vòng for bắt đầu từ i = 1, vì a[0] đã nằm sẵn trong best; so a[0] với ' +
            'chính nó là thừa.',
        );
      }
      askCompare(v, old, oldPos);
      best = v;
      pos = i;
      updates++;
      bestHist[i] = best;
      snap(
        [L('best = a[i];'), L('pos = i;')],
        `Cập nhật best = ${best} và pos = ${pos}. Trong các ô từ 0 đến ${i}, ` +
          `${best} là số lớn nhất.`,
        'swap',
        true,
      );
      // Điểm dừng: hai lệnh gán ở lần vào if thứ hai (nhiễu: quên gán pos, đảo chỗ).
      if (updates === 2) {
        askNext(
          steps[steps.length - 1],
          `\`a[${i}] = ${v}\` > \`best = ${old}\` nên vào trong if. ` +
            'Sau hai lệnh gán, `best` và `pos` là gì?',
          `best = ${best}, pos = ${pos}`,
          [
            `best = ${best}, pos = ${oldPos}`,
            `best = ${pos}, pos = ${best}`,
            `best = ${old}, pos = ${pos}`,
          ],
          2,
          `best nhận giá trị a[i] = ${v}, còn pos nhận chỉ số i = ${i}. ` +
            'Phải gán cả hai, nếu không pos sẽ trỏ sai ô.',
        );
      }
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
      askCompare(v, best, pos);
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
    A.lastIndexOf(best) !== pos
      ? `In ra "Lon nhat: ${best} tai vi tri ${pos}". Số ${best} có ở ô ${pos} và ô ${A.lastIndexOf(best)}. ` +
          `Chương trình in vị trí đầu tiên là ${pos}, vì chỉ cập nhật khi gặp số lớn hơn hẳn best.`
      : `In ra "Lon nhat: ${best} tai vi tri ${pos}". Số ${best} chỉ có ở ô ${pos}, ` +
          'và mọi ô khác đều nhỏ hơn nó.',
    'default',
  );
  // Điểm dừng: dòng in ra (nhiễu: vị trí cuối của best, đếm chỉ số từ 1).
  askNext(
    steps[steps.length - 1],
    'Vòng for đã dừng. Chương trình in ra dòng nào?',
    `Lon nhat: ${best} tai vi tri ${pos}`,
    [
      `Lon nhat: ${best} tai vi tri ${A.lastIndexOf(best)}`,
      `Lon nhat: ${best} tai vi tri ${pos + 1}`,
    ],
    1,
    `pos chỉ đổi khi gặp số lớn hơn hẳn best, nên giữ lần xuất hiện đầu tiên của ` +
      `${best}. Chỉ số mảng tính từ 0.`,
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'arrays',
  title: 'Mảng: tìm giá trị lớn nhất và vị trí',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  input,
  codeFor: (data) => makeCode(inputList(data, 'a', SAMPLE_A)),
  buildTrace,
};

export default viz;
