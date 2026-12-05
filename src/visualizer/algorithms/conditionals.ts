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

const code = `#include <iostream>
using namespace std;

int main() {
    int d;
    cin >> d;                    // nhập điểm, từ 0 đến 10
    if (d >= 8) {
        cout << "Gioi\\n";
    } else if (d >= 7) {
        cout << "Kha\\n";
    } else if (d >= 5) {
        cout << "Trung binh\\n";
    } else {
        cout << "Yeu\\n";
    }
    return 0;
}`;

/** Ba lần chạy chương trình với ba điểm khác nhau. */
const SCORES = [9, 6, 3];
const CONDS = ['d >= 8', 'd >= 7', 'd >= 5', 'else'];
const LIMITS = [8, 7, 5];
const OUTS = ['Gioi', 'Kha', 'Trung binh', 'Yeu'];

/** Ô nhập "Dữ liệu của em": điểm của từng lần chạy chương trình. */
const input: VizInputSpec = {
  fields: [
    {
      id: 'd',
      label: 'Điểm d của từng lần chạy',
      kind: 'int-list',
      default: SCORES,
      min: 0,
      max: 10,
      rangeWhy: 'vì điểm chỉ từ 0 đến 10',
      minLength: 1,
      maxLength: 4,
      lengthWhy: 'vì mỗi điểm là một lần chạy chương trình, nhiều hơn thì mô phỏng quá dài',
      hint: '1 đến 4 điểm từ 0 đến 10, cách nhau bằng dấu cách. Mỗi điểm là một lần chạy.',
    },
  ],
};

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
  const scores = inputList(data, 'd', SCORES);
  const RUNS = scores.length;
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };
  const condLine = [L('if (d >= 8)'), L('if (d >= 7)'), L('if (d >= 5)'), L('} else {')];
  const outLine = [
    L('"Gioi'),
    L('"Kha'),
    L('"Trung binh'),
    L('"Yeu'),
  ];
  const steps: TraceStep[] = [];
  // Kết quả kiểm từng điều kiện của lần chạy hiện tại
  let res: string[] = ['', '', '', ''];
  let resState: CellState[] = ['default', 'default', 'default', 'default'];
  let chosen = -1;
  let run = 0;
  let d: number | null = null;

  const snap = (line: number | number[], description: string, cur = -1): void => {
    const board: BoardView = {
      rows: [
        {
          label: 'điều kiện',
          cells: CONDS.map((c, k) => ({
            value: c,
            state: (k === cur ? 'compare' : 'default') as CellState,
          })),
          pointers: cur >= 0 ? [{ index: cur, label: 'đang kiểm' }] : [],
        },
        {
          label: 'kết quả',
          cells: res.map((v, k) => ({ value: v, state: resState[k] })),
        },
        {
          label: 'in ra',
          cells: OUTS.map((o, k) => ({
            value: o,
            state: (k === chosen ? 'selected' : chosen >= 0 ? 'muted' : 'default') as CellState,
          })),
        },
      ],
      // Nhãn cột trùng từ khoá trong code để học sinh dò ngay nhánh tương ứng.
      colLabels: ['if', 'else if', 'else if', 'else'],
      caption:
        d === null
          ? `Chương trình sẽ được chạy ${RUNS} lần với d = ${scores.join(', ')}`
          : `Lần chạy ${run + 1}/${RUNS} · d = ${d}`,
    };
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures: [],
      variables: { d: d === null ? '?' : String(d), 'lần chạy': String(run + 1) },
      board: JSON.parse(JSON.stringify(board)) as BoardView,
    });
  };

  // "d = 9, d = 6 và d = 3": liệt kê các lần chạy trong lời mở đầu.
  const each = scores.map((v) => `d = ${v}`);
  const listRuns =
    each.length === 1 ? each[0] : `${each.slice(0, -1).join(', ')} và ${each[each.length - 1]}`;

  snap(
    L('int d;'),
    'Chương trình xếp loại theo điểm d. Máy kiểm các điều kiện lần lượt từ trên xuống ' +
      'và chỉ chạy nhánh của điều kiện đúng đầu tiên; các nhánh còn lại bị bỏ qua. ' +
      `Ta chạy thử ${RUNS} lần với ${listRuns}.`,
  );

  // Mỗi kiểu câu hỏi chỉ hỏi một lần, ở lần chạy đầu tiên có tình huống đó.
  let askedFirst = false;
  let askedElseIf = false;
  let askedElse = false;
  let askedOnce = false;

  for (run = 0; run < RUNS; run++) {
    res = ['', '', '', ''];
    resState = ['default', 'default', 'default', 'default'];
    chosen = -1;
    d = scores[run];
    snap(
      L('cin >> d;'),
      `Lần chạy ${run + 1}: người dùng gõ ${d}, lệnh cin >> d lưu ${d} vào biến d.`,
    );
    let hit = -1;
    for (let k = 0; k < 3; k++) {
      const ok = d >= LIMITS[k];
      res[k] = ok ? 'đúng' : 'sai';
      resState[k] = ok ? 'selected' : 'muted';
      snap(
        condLine[k],
        `${k === 0 ? 'Kiểm' : 'Điều kiện trước sai nên xuống else if và kiểm'} ` +
          `${CONDS[k]}: ${d} >= ${LIMITS[k]} là ${ok ? 'ĐÚNG' : 'SAI'}. ` +
          (ok
            ? 'Vào nhánh này.'
            : k < 2
              ? 'Không vào nhánh này, xét điều kiện kế tiếp.'
              : 'Không còn else if nào nữa nên chuyển xuống else.'),
        k,
      );
      // Điểm dừng: điều kiện kiểm đầu tiên (nhiễu: nhảy thẳng tới nhánh "nhìn là
      // biết đúng"). Hỏi ở lần chạy có `d >= 8` sai, sau lần đã hỏi về else if.
      if (k === 0 && !ok && askedElseIf && !askedFirst) {
        askedFirst = true;
        const lastTrue = LIMITS.findIndex((x) => d !== null && d >= x);
        askNext(
          steps[steps.length - 1],
          `Lần chạy ${run + 1}: \`d = ${d}\`. Máy kiểm điều kiện nào trước tiên?`,
          `\`${CONDS[0]}\` (dòng \`if\` đầu tiên)`,
          [
            lastTrue < 0
              ? 'Nhảy thẳng xuống `else`'
              : `\`${CONDS[lastTrue]}\` (vì nó đúng)`,
            `\`${CONDS[2]}\` (gần ${d} nhất)`,
          ],
          0,
          'Máy luôn kiểm từ điều kiện trên cùng trở xuống, kể cả khi ta nhìn qua ' +
            'đã biết nó sai. Không có lệnh nào nhảy thẳng tới nhánh đúng.',
        );
      }
      // Điểm dừng: lần đầu xuống tới điều kiện else if thứ nhất.
      if (k === 1 && !askedElseIf) {
        askedElseIf = true;
        const yes = `Đúng: in "${OUTS[k]}"`;
        const no = `Sai: xuống kiểm \`${CONDS[k + 1]}\``;
        askNext(
          steps[steps.length - 1],
          `Với \`d = ${d}\`, \`${CONDS[k - 1]}\` sai. Bước kế kiểm \`${CONDS[k]}\`. ` +
            'Kết quả là gì?',
          ok ? yes : no,
          [ok ? no : yes, 'Sai: chạy luôn nhánh `else`'],
          0,
          `${d} >= ${LIMITS[k]} là ${ok ? 'đúng' : 'sai'}. ` +
            (ok
              ? 'Gặp điều kiện đúng là vào nhánh đó ngay.'
              : 'Điều kiện sai thì máy xét else if kế tiếp, chưa nhảy xuống else.'),
        );
      }
      if (ok) {
        hit = k;
        break;
      }
    }
    if (hit < 0) {
      hit = 3;
      res[3] = 'chạy';
      resState[3] = 'selected';
      snap(
        condLine[3],
        `Cả ba điều kiện đều sai vì ${d} < 5, nên nhánh else chạy. ` +
          'Nhánh else không có điều kiện, nó nhận mọi trường hợp còn lại.',
        3,
      );
      if (!askedElse) {
        askedElse = true;
        askNext(
          steps[steps.length - 1],
          `Với \`d = ${d}\`, cả ba điều kiện \`if\` và \`else if\` đều sai. ` +
            'Bước kế tiếp máy làm gì?',
          'In "Yeu" ngay, không kiểm thêm điều kiện nào',
          [
            `Kiểm \`d < ${LIMITS[2]}\` rồi mới in "Yeu"`,
            'Không in gì vì không có điều kiện nào đúng',
          ],
          1,
          'Nhánh else không có điều kiện, nó nhận mọi trường hợp mà các điều ' +
            'kiện phía trên đều sai.',
        );
      }
    }
    chosen = hit;
    for (let k = hit + 1; k < 4; k++) {
      res[k] = 'bỏ qua';
      resState[k] = 'muted';
    }
    snap(
      outLine[hit],
      `In ra "${OUTS[hit]}". ` +
        (hit < 3
          ? hit === 0
            ? `Các điều kiện bên dưới không được kiểm nữa, dù ${d} >= 7 và ` +
              `${d} >= 5 cũng đúng. Mỗi lần chạy chỉ một nhánh được thực hiện.`
            : 'Nhánh else bên dưới bị bỏ qua, vì mỗi lần chạy chỉ một nhánh được thực hiện.'
          : 'Lần này chỉ nhánh else được thực hiện.'),
    );
    // Điểm dừng: lần đầu có nhiều điều kiện cùng đúng nhưng chỉ in một dòng (bỏ
    // qua khi bước liền trước đã có câu hỏi).
    const trueOuts = OUTS.filter((_, k) => k < 3 && d !== null && d >= LIMITS[k]);
    if (!askedOnce && hit < 3 && trueOuts.length > 1 && !steps[steps.length - 2].predict) {
      askedOnce = true;
      askNext(
        steps[steps.length - 1],
        `Với \`d = ${d}\`, điều kiện \`${CONDS[hit]}\` đúng. ` +
          'Chương trình in ra những gì?',
        `Chỉ "${OUTS[hit]}"`,
        [trueOuts.map((o) => `"${o}"`).join(', '), `"${OUTS[hit]}" rồi "Yeu"`],
        1,
        'Sau khi một nhánh chạy, máy bỏ qua mọi else if và else còn lại, ' +
          'dù các điều kiện bên dưới cũng đúng.',
      );
    }
    snap(
      L('return 0;'),
      `Ra khỏi khối if, chạy return 0 và kết thúc lần chạy ${run + 1}. ` +
        `Lần này đã kiểm ${Math.min(hit + 1, 3)} điều kiện.` +
        (run === RUNS - 1
          ? ' Thứ tự các điều kiện ảnh hưởng tới kết quả: d >= 8 đứng trước nên ' +
            `điểm ${scores.find((v) => v >= LIMITS[0]) ?? '8 trở lên'} không bị xếp thành "Kha".`
          : ''),
    );
  }
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'conditionals',
  title: 'Câu lệnh rẽ nhánh if / else if / else',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  input,
  buildTrace,
};

export default viz;
