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

  /** Bước vừa chụp; chỉ trả về khi bước liền trước chưa có câu hỏi. */
  const askable = (): TraceStep | null =>
    steps.length >= 2 && !steps[steps.length - 2].predict ? steps[steps.length - 1] : null;
  let upperSeen = 0;
  let askedConvert = false;
  let askedOther = false;

  for (i = 0; i < n; i++) {
    const c = s[i];
    const code0 = c.charCodeAt(0);
    if (isUpper(c)) {
      const oldDem = dem;
      dem++;
      upperSeen++;
      snap(
        [L('for (int i = 0;'), L("if (s[i] >= 'A'"), L('dem++;')],
        `i = ${i}: s[${i}] = '${c}', mã ${code0}. Mã nằm trong đoạn 65..90 ` +
          `nên '${c}' là chữ hoa. dem tăng lên ${dem}.`,
        'highlight',
      );
      // Điểm dừng: lần thứ 3 gặp chữ hoa (nhiễu: chọn nhầm nhánh, quên tăng dem).
      const st = askable();
      if (upperSeen === 3 && st) {
        askNext(
          st,
          `Vòng for tới \`i = ${i}\`, \`s[${i}] = '${c}'\` (mã ${code0}), ` +
            `\`dem = ${oldDem}\`. Nhánh nào chạy và \`dem\` thành mấy?`,
          `Nhánh chữ hoa, dem = ${dem}`,
          [`Nhánh chữ thường, dem = ${oldDem}`, `Cả hai if sai, dem = ${oldDem}`],
          0,
          `Mã ${code0} nằm trong đoạn 65..90 ('A'..'Z') nên if đầu đúng và dem++ ` +
            'chạy. Nhánh else if bị bỏ qua.',
        );
      }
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
      // Điểm dừng: lần đổi chữ đầu tiên (nhiễu: trừ 97, cộng 32, quên ghi lại).
      const st = askable();
      if (!askedConvert && st) {
        askedConvert = true;
        const A0 = 'A'.charCodeAt(0);
        const a0 = 'a'.charCodeAt(0);
        askNext(
          st,
          `\`s[${i}] = '${c}'\` có mã ${code0} (mã 'a' là ${a0}, mã 'A' là ${A0}). ` +
            "Sau lệnh `s[i] = s[i] - ('a' - 'A');` mã của `s[i]` là bao nhiêu?",
          String(code0 - DIFF),
          [String(code0 - a0), String(code0 + DIFF), String(code0)],
          1,
          `'a' - 'A' = ${a0} - ${A0} = ${DIFF}, nên mã mới là ${code0} - ${DIFF} = ` +
            `${code0 - DIFF}, đúng là mã của '${up}'.`,
        );
      }
    } else {
      snap(
        [L('for (int i = 0;'), L("if (s[i] >= 'A'"), L("} else if (s[i] >= 'a'")],
        `i = ${i}: s[${i}] là dấu cách, mã ${code0}. Không phải chữ hoa, cũng ` +
          'không phải chữ thường, nên cả hai if đều sai và bỏ qua.',
        'compare',
      );
      // Điểm dừng: lần đầu gặp ký tự không phải chữ cái.
      const st = askable();
      if (!askedOther && st) {
        askedOther = true;
        askNext(
          st,
          `Vòng for tới \`i = ${i}\`, \`s[${i}]\` là dấu cách (mã ${code0}), ` +
            `\`dem = ${dem}\`. Chuyện gì xảy ra?`,
          'Cả hai if đều sai, không làm gì',
          [
            `Nhánh chữ thường: mã giảm còn ${code0 - DIFF}`,
            `Nhánh chữ hoa: dem tăng lên ${dem + 1}`,
          ],
          2,
          `Mã ${code0} không nằm trong 65..90 cũng không nằm trong 97..122, ` +
            'nên cả if và else if đều sai. Dấu cách giữ nguyên.',
        );
      }
    }
  }
  snap(
    L('for (int i = 0;'),
    `i++ làm i = ${n}. Điều kiện i < s.size() là ${n} < ${n}: sai, vòng for dừng. ` +
      'Không được đọc s[13], vì ô đó nằm ngoài xâu.',
  );
  // Điểm dừng: điều kiện dừng (nhiễu: lệch 1, đọc ô ngoài xâu).
  {
    const st = askable();
    if (st) {
      askNext(
        st,
        `Vừa xử lý xong \`i = ${n - 1}\`. Máy chạy \`i++\` rồi kiểm ` +
          '`i < (int)s.size()`. Chuyện gì xảy ra?',
        `i = ${n}, vòng for dừng`,
        [`i = ${n}, xét tiếp s[${n}]`, `i = ${n - 1}, vòng for dừng`],
        1,
        `s.size() = ${n} nên chỉ số hợp lệ là 0..${n - 1}. i = ${n} làm ` +
          `${n} < ${n} sai, vòng dừng trước khi đọc s[${n}].`,
      );
    }
  }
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
