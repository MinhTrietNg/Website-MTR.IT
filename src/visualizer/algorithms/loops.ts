import type {
  AlgorithmVisualization,
  BoardRow,
  BoardView,
  CellState,
  TraceStep,
  VizInputSpec,
  VizInputValues,
} from '../types';
import { EMPTY_GRAPH } from '../types';
import { inputInt } from '../customInput';

const SAMPLE_N1 = 5;
const SAMPLE_N2 = 4096;

/** Ô nhập "Dữ liệu của em": n của vòng for và số đem đếm chữ số ở vòng while. */
const input: VizInputSpec = {
  fields: [
    {
      id: 'n',
      label: 'Phần 1: n (tính 1 + 2 + ... + n)',
      kind: 'int',
      default: SAMPLE_N1,
      min: 1,
      max: 10,
      rangeWhy: 'vì mỗi vòng lặp là một cột của bảng, nhiều hơn 10 cột thì không vừa màn hình',
      hint: 'Một số nguyên từ 1 đến 10.',
    },
    {
      id: 'm',
      label: 'Phần 2: số cần đếm chữ số',
      kind: 'int',
      default: SAMPLE_N2,
      min: 0,
      max: 99999,
      rangeWhy: 'vì mỗi chữ số là một vòng while, bảng chỉ vừa 5 vòng',
      hint: 'Một số nguyên từ 0 đến 99999. Thử số 0 để xem ca đặc biệt.',
    },
  ],
};

/** Mã C++ với dữ liệu cho trước (dữ liệu mẫu hoặc dữ liệu của em). */
const makeCode = (n1: number, n2: number): string => `#include <iostream>
using namespace std;

int main() {
    // Phần 1: vòng for tính s = 1 + 2 + ... + n
    int n = ${n1};
    int s = 0;
    for (int i = 1; i <= n; i++) {
        s += i;          // nghĩa là s = s + i
    }
    cout << "Tong = " << s << "\\n";

    // Phần 2: vòng while đếm chữ số của n
    n = ${n2};            // dùng lại biến n
    int cnt = 0;
    while (n > 0) {
        n /= 10;         // nghĩa là n = n / 10: bỏ chữ số cuối
        cnt++;           // nghĩa là cnt = cnt + 1
    }
    cout << "So chu so = " << cnt << "\\n";
    return 0;
}`;

const code = makeCode(SAMPLE_N1, SAMPLE_N2);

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
  const N1 = inputInt(data, 'n', SAMPLE_N1);
  const N2 = inputInt(data, 'm', SAMPLE_N2);
  const lines = makeCode(N1, N2).split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };
  const steps: TraceStep[] = [];
  const push = (
    line: number | number[],
    description: string,
    board: BoardView,
    variables: Record<string, string>,
  ): void => {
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

  // ---------- Phần 1: for ----------
  // sHist[k] = giá trị s ngay sau vòng có i = k + 1
  const sHist: (number | null)[] = Array.from({ length: N1 }, () => null);
  let s = 0;
  let i = 0;
  const board1 = (
    iState: CellState,
    sMark = -1,
    caption = '',
  ): BoardView => {
    const iRow: BoardRow = {
      label: 'i',
      cells: Array.from({ length: N1 }, (_, k) => {
        const v = k + 1;
        let state: CellState = 'default';
        if (v < i) state = 'sorted';
        if (v === i) state = iState;
        return { value: String(v), state };
      }),
      pointers: i >= 1 && i <= N1 ? [{ index: i - 1, label: 'i' }] : [],
    };
    const sRow: BoardRow = {
      label: 's',
      cells: sHist.map((v, k) => ({
        value: v === null ? '' : String(v),
        state: (k === sMark ? 'swap' : v === null ? 'default' : 'sorted') as CellState,
      })),
    };
    return {
      rows: [iRow, sRow],
      colLabels: Array.from({ length: N1 }, (_, k) => `vòng ${k + 1}`),
      caption: caption || `n = ${N1} · s = ${s}${i >= 1 ? ` · i = ${i}` : ''}`,
    };
  };
  const vars1 = (): Record<string, string> => ({
    n: String(N1),
    s: String(s),
    i: i >= 1 && !loopEnded ? String(i) : '—',
  });
  // Sau khi vòng for kết thúc, biến i (khai báo trong for) không còn tồn tại.
  let loopEnded = false;

  push(
    [L('int n = '), L('int s = 0;')],
    `Tạo hai biến: n = ${N1} (tính tổng từ 1 đến ${N1}) và s = 0. Biến s giữ tổng ` +
      'đang cộng dồn. Ban đầu chưa cộng số nào nên s bằng 0.',
    board1('default'),
    vars1(),
  );

  i = 1;
  push(
    L('for (int i = 1;'),
    'Vòng for bắt đầu: phần "int i = 1" chỉ chạy đúng một lần, tạo biến đếm i = 1. ' +
      `Kiểm điều kiện i <= n: 1 <= ${N1} đúng, nên vào thân vòng lặp.`,
    board1('active'),
    vars1(),
  );
  for (; i <= N1; ) {
    const old = s;
    s += i;
    sHist[i - 1] = s;
    push(
      L('s += i;'),
      i === 1
        ? `s += i nghĩa là s = s + i. Lúc này s = ${old} + ${i} = ${s}. ` +
            `Ô "s" ở vòng ${i} ghi giá trị mới.`
        : `s = ${old} + ${i} = ${s}.`,
      board1('active', i - 1),
      vars1(),
    );
    // Điểm dừng: lần cộng thứ 3, hỏi s mới (nhiễu: gán s = i, quên cộng).
    if (i === 3) {
      askNext(
        steps[steps.length - 1],
        `Lệnh \`s += i\` sắp chạy với \`s = ${old}\`, \`i = ${i}\`. ` +
          'Sau lệnh này `s` bằng mấy?',
        String(s),
        [String(i), String(old), String(old + i + 1)],
        1,
        `s += i nghĩa là s = s + i: lấy s cũ (${old}) cộng thêm i (${i}). ` +
          'Lệnh này không thay s bằng i.',
      );
    }
    const oldI = i;
    i++;
    if (i <= N1) {
      push(
        L('for (int i = 1;'),
        oldI === 1
          ? `Hết thân vòng, chạy i++ (nghĩa là i = i + 1): i từ ${oldI} thành ${i}. ` +
              `Kiểm lại i <= n: ${i} <= ${N1} đúng, nên chạy thân vòng thêm lần nữa.`
          : `i++: i = ${i}. ${i} <= ${N1} đúng, chạy tiếp.`,
        board1('active'),
        vars1(),
      );
    } else {
      push(
        L('for (int i = 1;'),
        `Chạy i++: i từ ${oldI} thành ${i}. Kiểm i <= n: ${i} <= ${N1} sai, ` +
          `nên vòng for dừng. Thân vòng đã chạy đúng ${N1} lần.`,
        board1('default', -1, `i = ${i} > n = ${N1}: thoát vòng for · s = ${s}`),
        vars1(),
      );
      askNext(
        steps[steps.length - 1],
        `Vừa xong thân vòng với \`i = ${oldI}\`. Máy chạy \`i++\` rồi kiểm ` +
          '`i <= n`. Chuyện gì xảy ra?',
        `i = ${i}, vòng for dừng`,
        [`i = ${oldI}, vòng for dừng`, `i = ${i}, chạy thêm một vòng`],
        2,
        `i++ đưa i lên ${i}; ${i} <= ${N1} sai nên thoát vòng. Thân vòng đã ` +
          `chạy với i từ 1 đến ${N1}.`,
      );
    }
  }
  loopEnded = true;
  push(
    L('cout << "Tong = "'),
    `In ra "Tong = ${s}". Hàng "s" cho thấy tổng tăng dần: ` +
      `${sHist.join(', ')}. Biến i khai báo trong for nên ra khỏi vòng thì ` +
      'không còn tồn tại, ô i chỉ còn gạch ngang.',
    board1('default', -1, `Kết quả phần 1: s = ${s}`),
    vars1(),
  );

  // ---------- Phần 2: while ----------
  let n = N2;
  let cnt = 0;
  const digits = String(N2).split('');
  // Cột "đầu" rồi mỗi chữ số một vòng (số 0 không chạy vòng nào, vẫn chừa một cột).
  const nHist: (number | null)[] = [N2, ...digits.map(() => null)];
  const cHist: (number | null)[] = [0, ...digits.map(() => null)];
  let round = 0; // số vòng while đã chạy xong
  let askedZero = false;
  const board2 = (mark: 'n' | 'cnt' | 'cond' | 'none', caption = ''): BoardView => {
    const removed = round; // số chữ số cuối đã bị bỏ
    const hist = (arr: (number | null)[], isMark: boolean): BoardRow['cells'] =>
      arr.map((v, k) => ({
        value: v === null ? '' : String(v),
        state: (v === null
          ? 'default'
          : k === round && isMark
            ? 'swap'
            : k === round
              ? 'active'
              : 'sorted') as CellState,
      }));
    return {
      rows: [
        {
          label: 'chữ số',
          cells: [
            ...digits.map((d, k) => ({
              value: d,
              state: (k >= digits.length - removed
                ? 'muted'
                : mark === 'cond' && n > 0
                  ? 'compare'
                  : 'default') as CellState,
            })),
            { value: '', state: 'default' as CellState },
          ],
        },
        { label: 'n', cells: hist(nHist, mark === 'n') },
        { label: 'cnt', cells: hist(cHist, mark === 'cnt') },
      ],
      colLabels: ['đầu', ...digits.map((_, k) => `vòng ${k + 1}`)],
      caption: caption || `n = ${n} · cnt = ${cnt}`,
    };
  };
  const vars2 = (): Record<string, string> => ({
    n: String(n),
    cnt: String(cnt),
    s: String(s),
  });

  push(
    [L('// dùng lại biến n'), L('int cnt = 0;')],
    `Phần 2: gán lại n = ${N2} (giá trị cũ ${N1} bị ghi đè) và tạo ` +
      'cnt = 0 để đếm số chữ số. Cách làm: bỏ dần chữ số cuối của n và đếm, ' +
      'tới khi n hết chữ số (n = 0) thì dừng.',
    board2('none'),
    vars2(),
  );
  while (true) {
    if (n > 0) {
      push(
        L('while (n > 0)'),
        round === 0
          ? `Kiểm điều kiện n > 0: ${n} > 0 đúng, nên chạy thân vòng while. ` +
              'Khác với for, while chỉ có điều kiện; việc thay đổi n nằm trong thân vòng.'
          : `n > 0: ${n} > 0 đúng, chạy tiếp vòng ${round + 1}.`,
        board2('cond'),
        vars2(),
      );
      // Điểm dừng: lần đầu n còn chữ số cuối là 0 (nhiễu: tưởng gặp 0 là dừng).
      if (round > 0 && n % 10 === 0 && !askedZero) {
        askedZero = true;
        askNext(
          steps[steps.length - 1],
          `\`n = ${n}\` có chữ số cuối là 0. Máy kiểm \`while (n > 0)\`. ` +
            'Chuyện gì xảy ra?',
          `Chạy tiếp vòng ${round + 1}`,
          ['Vòng while dừng vì gặp chữ số 0'],
          0,
          `Điều kiện so cả số n với 0, không xét chữ số cuối: ${n} > 0 đúng. ` +
            'Vòng chỉ dừng khi n đúng bằng 0.',
        );
      }
    } else {
      push(
        L('while (n > 0)'),
        `Kiểm điều kiện n > 0: ${n} > 0 sai, nên vòng while dừng. ` +
          (round === 0
            ? 'Thân vòng không chạy lần nào, vì while kiểm điều kiện trước khi vào thân.'
            : `Thân vòng đã chạy ${round} lần, mỗi lần bỏ đúng một chữ số.`),
        board2('none', `n = 0: thoát vòng while · cnt = ${cnt}`),
        vars2(),
      );
      askNext(
        steps[steps.length - 1],
        (round === 0 ? `Ngay từ đầu \`n = ${n}\`. ` : `Sau vòng ${round}, \`n = ${n}\`. `) +
          'Máy kiểm `while (n > 0)`. ' +
          'Chuyện gì xảy ra?',
        n > 0 ? 'Chạy thêm một vòng nữa' : 'Vòng while dừng',
        [n > 0 ? 'Vòng while dừng' : 'Chạy thêm một vòng nữa'],
        1,
        `${n} > 0 là ${n > 0 ? 'đúng' : 'sai'}. Mỗi vòng bỏ một chữ số, ` +
          'nên khi n hết chữ số thì vòng dừng.',
      );
      break;
    }
    const old = n;
    n = Math.floor(n / 10);
    round++;
    nHist[round] = n;
    cHist[round] = cnt;
    push(
      L('n /= 10;'),
      round === 1
        ? `n /= 10 nghĩa là n = n / 10. Chia hai số nguyên thì C++ bỏ phần lẻ: ` +
            `${old} / 10 = ${n}` +
            // Chia hết thì không có phần lẻ để đem ra so.
            (old % 10 === 0 ? '. ' : ` (không phải ${(old / 10).toFixed(1).replace('.', ',')}). `) +
            `Chữ số cuối ${old % 10} bị bỏ đi.`
        : `n = ${old} / 10 = ${n}, bỏ chữ số cuối ${old % 10}.`,
      board2('n'),
      vars2(),
    );
    // Điểm dừng: lần chia đầu tiên (nhiễu: chia số thực, làm tròn, nhầm với %).
    if (round === 1) {
      askNext(
        steps[steps.length - 1],
        `Lệnh \`n /= 10\` sắp chạy với \`n = ${old}\`. Sau lệnh này \`n\` bằng mấy?`,
        String(n),
        [
          // Chia hết thì "409,0" cũng là đáp án đúng nên không dùng làm nhiễu.
          ...(old % 10 === 0 ? [] : [(old / 10).toFixed(1).replace('.', ',')]),
          String(Math.round(old / 10)),
          String(old % 10),
          String(old - 10),
        ],
        0,
        `n và 10 đều là số nguyên nên phép chia bỏ phần lẻ: ${old} / 10 = ${n}. ` +
          `Chữ số cuối ${old % 10} mất đi.`,
      );
    }
    const oc = cnt;
    cnt++;
    cHist[round] = cnt;
    push(
      L('cnt++;'),
      round === 1
        ? `cnt++ nghĩa là cnt = cnt + 1: cnt từ ${oc} thành ${cnt}, ` +
            `đã đếm được ${cnt} chữ số.`
        : `cnt từ ${oc} lên ${cnt}.`,
      board2('cnt'),
      vars2(),
    );
  }
  push(
    [L('cout << "So chu so = "'), L('return 0;')],
    N2 === 0
      ? 'In ra "So chu so = 0", dù số 0 viết ra có 1 chữ số. Vòng while không chạy lần nào ' +
        'nên cnt vẫn là 0. Đây là ca đặc biệt: muốn đúng thì phải xử lý riêng khi n = 0.'
      : `In ra "So chu so = ${cnt}": số ${N2} có ${cnt} chữ số. Hàng "n" cho thấy ` +
        `n lần lượt là ${nHist.join(', ')}, mỗi vòng ngắn đi một chữ số. ` +
        'Lưu ý: nếu ban đầu n = 0 thì vòng while không chạy lần nào và cnt = 0.',
    board2('none', `Kết quả phần 2: cnt = ${cnt}`),
    vars2(),
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'loops',
  title: 'Vòng lặp for và while',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  input,
  codeFor: (data) =>
    makeCode(inputInt(data, 'n', SAMPLE_N1), inputInt(data, 'm', SAMPLE_N2)),
  buildTrace,
};

export default viz;
