import type {
  AlgorithmVisualization,
  BoardView,
  CellState,
  TraceStep,
  VizInputSpec,
  VizInputValues,
} from '../types';
import { EMPTY_GRAPH } from '../types';
import { inputInt } from '../customInput';

const SAMPLE_N = 472;
const SAMPLE_A = 10;

/** Ô nhập "Dữ liệu của em": số n đem tách chữ số và giá trị đầu của a. */
const input: VizInputSpec = {
  fields: [
    {
      id: 'n',
      label: 'Số n gõ vào cin',
      kind: 'int',
      default: SAMPLE_N,
      min: 100,
      max: 999,
      rangeWhy: 'vì code tách đúng ba chữ số: hàng trăm, hàng chục, hàng đơn vị',
      hint: 'Một số có ba chữ số, từ 100 đến 999.',
    },
    {
      id: 'a',
      label: 'Giá trị ban đầu của a',
      kind: 'int',
      default: SAMPLE_A,
      min: 0,
      max: 99,
      rangeWhy: 'để kết quả các phép gán gộp còn nhỏ, dễ nhẩm theo',
      hint: 'Một số nguyên từ 0 đến 99.',
    },
  ],
};

/** Mã C++ với dữ liệu cho trước (dữ liệu mẫu hoặc dữ liệu của em). */
const makeCode = (n: number, a: number): string => `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;                // gõ: ${n}
    int tram = n / 100;
    int chuc = n / 10 % 10;
    int dv = n % 10;
    int t = 2 + 3 * 4;
    int u = (2 + 3) * 4;
    int a = ${a};
    a += 5;
    a -= 3;
    a *= 2;
    a /= 5;
    a %= 3;
    a++;
    cout << tram << chuc << dv << " " << t << " " << u << " " << a << "\\n";
    return 0;
}`;

const code = makeCode(SAMPLE_N, SAMPLE_A);

const NAMES = ['n', 'tram', 'chuc', 'dv', 't', 'u', 'a'];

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

/** Số thực viết kiểu Việt Nam, tối đa 2 chữ số thập phân: 4.72 → "4,72". */
const real = (x: number): string => String(Math.round(x * 100) / 100).replace('.', ',');

function buildTrace(data?: VizInputValues): TraceStep[] {
  const n = inputInt(data, 'n', SAMPLE_N);
  const a0 = inputInt(data, 'a', SAMPLE_A);
  const lines = makeCode(n, a0).split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };
  const steps: TraceStep[] = [];
  // Giá trị từng biến; null = chưa khai báo
  const val: Record<string, string | null> = {};
  for (const nm of NAMES) val[nm] = null;

  const snap = (
    line: number,
    description: string,
    calc: string,
    mark: { written?: string; read?: string[] } = {},
  ): void => {
    const board: BoardView = {
      rows: [
        {
          label: 'giá trị',
          cells: NAMES.map((nm) => {
            const v = val[nm];
            let state: CellState = v === null ? 'muted' : 'default';
            if (mark.read?.includes(nm)) state = 'compare';
            if (mark.written === nm) state = 'swap';
            return { value: v === null ? '' : v, state };
          }),
        },
      ],
      colLabels: NAMES,
      caption: calc,
    };
    const variables: Record<string, string> = {};
    for (const nm of NAMES) if (val[nm] !== null) variables[nm] = val[nm] as string;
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

  val.n = '?';
  snap(L('int n;'), 'Khai báo int n. Ô n chưa có giá trị.', 'Mỗi cột là một biến', {
    written: 'n',
  });
  val.n = String(n);
  snap(L('cin >> n;'), `Người dùng gõ ${n}, cin lưu ${n} vào n.`, `n = ${n}`, {
    written: 'n',
  });

  const tram = Math.trunc(n / 100);
  val.tram = String(tram);
  snap(
    L('int tram'),
    `n / 100 là chia nguyên: ${n} / 100 = ${tram}, phần lẻ bị bỏ đi chứ không làm tròn. ` +
      `Đó là chữ số hàng trăm.`,
    `tram = ${n} / 100 = ${tram}`,
    { written: 'tram', read: ['n'] },
  );
  // Điểm dừng: chia nguyên lần đầu (nhiễu: chia thực, làm tròn, nhầm với %).
  askNext(
    steps[steps.length - 1],
    `\`n = ${n}\`. Lệnh \`int tram = n / 100;\` sắp chạy. \`tram\` bằng mấy?`,
    String(tram),
    [real(n / 100), String(Math.round(n / 100)), String(n % 100)],
    1,
    `n và 100 đều là số nguyên nên ${n} / 100 là chia nguyên: lấy phần nguyên ` +
      `${tram}, bỏ phần lẻ chứ không làm tròn.`,
  );

  const q = Math.trunc(n / 10);
  snap(
    L('int chuc'),
    `Dấu / và % cùng mức ưu tiên nên tính từ trái sang phải. Trước hết ${n} / 10 = ${q}, ` +
      'tức là bỏ chữ số cuối.',
    `n / 10 % 10 = ${q} % 10`,
    { read: ['n'] },
  );
  const chuc = q % 10;
  val.chuc = String(chuc);
  snap(
    L('int chuc'),
    `Sau đó ${q} % 10 là phần dư khi chia ${q} cho 10, bằng ${chuc}. ` +
      `Vậy chữ số hàng chục là ${chuc}.`,
    `chuc = ${q} % 10 = ${chuc}`,
    { written: 'chuc' },
  );
  // Điểm dừng: phép % (nhiễu: lấy thương, chia thực, nhầm % là phần trăm).
  askNext(
    steps[steps.length - 1],
    `Đã có \`n / 10 = ${q}\`. Máy tính tiếp \`${q} % 10\`. \`chuc\` bằng mấy?`,
    String(chuc),
    [String(Math.trunc(q / 10)), real(q / 10)],
    2,
    `% là phép lấy phần dư: ${q} = ${Math.trunc(q / 10)} × 10 + ${chuc}, nên ` +
      `${q} % 10 = ${chuc}. Thương ${Math.trunc(q / 10)} là kết quả của phép /, không phải %.`,
  );

  const dv = n % 10;
  val.dv = String(dv);
  snap(
    L('int dv'),
    `n % 10 lấy phần dư khi chia cho 10: ${n} = ${q} × 10 + ${dv}, nên dv = ${dv}, ` +
      'chính là chữ số hàng đơn vị.',
    `dv = ${n} % 10 = ${dv}`,
    { written: 'dv', read: ['n'] },
  );

  snap(
    L('int t = 2 + 3 * 4;'),
    'Phép nhân được ưu tiên hơn phép cộng, nên máy tính 3 × 4 = 12 trước.',
    '2 + 3 * 4 = 2 + 12',
  );
  // Điểm dừng: thứ tự ưu tiên (nhiễu: tính từ trái sang phải).
  {
    const [p, q2, r] = [2, 3, 4];
    askNext(
      steps[steps.length - 1],
      `Lệnh \`int t = ${p} + ${q2} * ${r};\` sắp chạy. Máy tính phép nào trước?`,
      `\`${q2} * ${r}\` = ${q2 * r}`,
      [`\`${p} + ${q2}\` = ${p + q2}`, 'Không tính được: máy báo lỗi vì thiếu ngoặc'],
      0,
      'Phép nhân, chia, % được ưu tiên hơn cộng, trừ, giống quy tắc trong toán. ' +
        'Chỉ khi cùng mức ưu tiên máy mới tính từ trái sang phải.',
    );
  }
  val.t = '14';
  snap(
    L('int t = 2 + 3 * 4;'),
    'Rồi mới cộng: 2 + 12 = 14. Nếu tính từ trái sang thì sẽ ra 20, sai.',
    't = 2 + 12 = 14',
    { written: 't' },
  );
  snap(
    L('int u = (2 + 3) * 4;'),
    'Có ngoặc tròn thì phần trong ngoặc được tính trước: 2 + 3 = 5.',
    '(2 + 3) * 4 = 5 * 4',
  );
  val.u = '20';
  snap(
    L('int u = (2 + 3) * 4;'),
    'Sau đó 5 × 4 = 20. Không chắc thứ tự thì cứ thêm ngoặc cho rõ.',
    'u = 5 * 4 = 20',
    { written: 'u' },
  );

  let a = a0;
  val.a = String(a);
  snap(L('int a = '), `Tạo biến a = ${a} để thử các phép gán gộp.`, `a = ${a}`, {
    written: 'a',
  });

  const ops: { needle: string; apply: (x: number) => number; text: string }[] = [
    { needle: 'a += 5;', apply: (x) => x + 5, text: 'a += 5 nghĩa là a = a + 5' },
    { needle: 'a -= 3;', apply: (x) => x - 3, text: 'a -= 3 nghĩa là a = a - 3' },
    { needle: 'a *= 2;', apply: (x) => x * 2, text: 'a *= 2 nghĩa là a = a × 2' },
    {
      needle: 'a /= 5;',
      apply: (x) => Math.trunc(x / 5),
      text: 'a /= 5 nghĩa là a = a / 5, vẫn là chia nguyên',
    },
    {
      needle: 'a %= 3;',
      apply: (x) => x % 3,
      text: 'a %= 3 nghĩa là a = a % 3, lấy phần dư khi chia cho 3',
    },
    { needle: 'a++;', apply: (x) => x + 1, text: 'a++ tăng a thêm 1, giống a += 1' },
  ];
  const sym: Record<string, string> = {
    'a += 5;': '+ 5',
    'a -= 3;': '- 3',
    'a *= 2;': '* 2',
    'a /= 5;': '/ 5',
    'a %= 3;': '% 3',
    'a++;': '+ 1',
  };
  for (const op of ops) {
    const old = a;
    a = op.apply(a);
    val.a = String(a);
    let extra = '';
    if (op.needle === 'a /= 5;') extra = ` (${old} chia 5 được ${a}, dư ${old % 5} bị bỏ)`;
    if (op.needle === 'a %= 3;') extra = ` (${old} = ${Math.trunc(old / 3)} × 3 + ${a})`;
    snap(
      L(op.needle),
      `${op.text}: a đang là ${old}, giờ thành ${a}${extra}.`,
      `a = ${old} ${sym[op.needle]} = ${a}`,
      { written: 'a', read: [] },
    );
    // Điểm dừng: gán gộp *= (nhiễu: hiểu thành += hoặc gán thẳng).
    if (op.needle === 'a *= 2;') {
      askNext(
        steps[steps.length - 1],
        `\`a\` đang là ${old}. Lệnh \`a *= 2;\` sắp chạy. Sau lệnh này \`a\` bằng mấy?`,
        String(a),
        [String(old + 2), '2', String(old)],
        2,
        `a *= 2 nghĩa là a = a * 2: lấy a cũ (${old}) nhân 2 được ${a}. ` +
          'Nó không phải cộng thêm 2, cũng không gán a bằng 2.',
      );
    }
    // Điểm dừng: gán gộp %= (nhiễu: chia thực, chia nguyên, quên cập nhật).
    if (op.needle === 'a %= 3;') {
      askNext(
        steps[steps.length - 1],
        `\`a\` đang là ${old}. Lệnh \`a %= 3;\` sắp chạy. Sau lệnh này \`a\` bằng mấy?`,
        String(a),
        [real(old / 3), String(old - 3), String(old)],
        0,
        `a %= 3 nghĩa là a = a % 3, lấy phần dư khi chia ${old} cho 3: ` +
          `${old} = ${Math.trunc(old / 3)} × 3 + ${a}, nên a = ${a}.`,
      );
    }
  }

  const out = `${tram}${chuc}${dv} ${val.t} ${val.u} ${a}`;
  snap(
    L('cout << tram'),
    `In ba chữ số liền nhau rồi t, u, a: màn hình hiện ${out}. ` +
      `Ghép ba chữ số lại ta được đúng số ${n} ban đầu.`,
    `Màn hình: ${out}`,
    { read: ['tram', 'chuc', 'dv', 't', 'u', 'a'] },
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'operators-expressions',
  title: 'Toán tử và biểu thức',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  input,
  codeFor: (data) => makeCode(inputInt(data, 'n', SAMPLE_N), inputInt(data, 'a', SAMPLE_A)),
  buildTrace,
};

export default viz;
