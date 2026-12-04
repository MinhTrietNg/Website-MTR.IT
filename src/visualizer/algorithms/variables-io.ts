import type {
  AlgorithmVisualization,
  BoardView,
  CellState,
  TraceStep,
  VizInputSpec,
  VizInputValues,
} from '../types';
import { EMPTY_GRAPH } from '../types';
import { TEXT_ALPHABET, inputInt, inputText } from '../customInput';

const SAMPLE_TUOI = 13;
const SAMPLE_LOP = 'A';
const SAMPLE_A = 2000000000;
/** Giá trị lớn nhất của int 4 byte. */
const INT_MAX = 2 ** 31 - 1;

/**
 * Ô nhập "Dữ liệu của em": tuổi và lớp gõ vào cin, và số a đem cộng với chính
 * nó. Điểm (số thực) giữ nguyên 8.75 vì bảng nhập chỉ nhận số nguyên.
 */
const input: VizInputSpec = {
  fields: [
    {
      id: 'tuoi',
      label: 'Tuổi gõ vào cin',
      kind: 'int',
      default: SAMPLE_TUOI,
      min: 1,
      max: 120,
      rangeWhy: 'vì đây là tuổi của một người',
      hint: 'Một số nguyên từ 1 đến 120.',
    },
    {
      id: 'lop',
      label: 'Ký tự lớp gõ vào cin',
      kind: 'text',
      default: SAMPLE_LOP,
      minLength: 1,
      maxLength: 1,
      lengthWhy: 'vì biến kiểu char chỉ chứa đúng một ký tự',
      alphabet: TEXT_ALPHABET.alnum,
      hint: 'Đúng một chữ cái không dấu hoặc một chữ số, ví dụ A.',
    },
    {
      id: 'a',
      label: 'Số a (đem cộng a + a)',
      kind: 'int',
      default: SAMPLE_A,
      min: 1,
      max: INT_MAX,
      rangeWhy: 'vì a là biến int, chứa được nhiều nhất 2147483647',
      hint: 'Từ 1 đến 2147483647. Thử số nhỏ như 1000 để thấy khi nào không tràn.',
    },
  ],
};

/** Mã C++ với dữ liệu cho trước (dữ liệu mẫu hoặc dữ liệu của em). */
const makeCode = (tuoi: number, lop: string, a: number): string => `#include <bits/stdc++.h>
using namespace std;

int main() {
    int tuoi;
    double diem;
    char lop;
    cin >> tuoi >> diem >> lop;   // gõ: ${tuoi} 8.75 ${lop}
    tuoi = tuoi + 1;
    int a = ${a};
    int tongInt = a + a;          // ${2 * a > INT_MAX ? 'tràn số!' : 'vừa int'}
    long long x = ${a};
    long long tongLL = x + x;
    cout << tuoi << " " << diem << " " << lop << "\\n";
    cout << tongInt << "\\n";
    cout << tongLL << "\\n";
    return 0;
}`;

const code = makeCode(SAMPLE_TUOI, SAMPLE_LOP, SAMPLE_A);

/** Cách đọc gọn một số tròn tỉ trong lời dẫn: 2000000000 → "2 tỉ". */
const short = (v: number): string =>
  v >= 1e9 && v % 1e9 === 0 ? `${v / 1e9} tỉ` : String(v);
/** Số kèm cách đọc trong ngoặc khi tròn tỉ: "2000000000 (2 tỉ)". */
const full = (v: number): string => (short(v) === String(v) ? String(v) : `${v} (${short(v)})`);

/** Một ô nhớ: tên biến, kiểu, số byte và giá trị hiện tại. */
interface Slot {
  name: string;
  type: string;
  bytes: number;
  value: string;
}

const ALL = ['tuoi', 'diem', 'lop', 'a', 'tongInt', 'x', 'tongLL'];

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
  const T = inputInt(data, 'tuoi', SAMPLE_TUOI);
  const LOP = inputText(data, 'lop', SAMPLE_LOP);
  const AV = inputInt(data, 'a', SAMPLE_A);
  const SUM = 2 * AV;
  const overflow = SUM > INT_MAX;
  // int 4 byte bị tràn thì trên máy thường dùng kết quả quay vòng theo 2^32.
  const tongInt = overflow ? SUM - 2 ** 32 : SUM;
  const lines = makeCode(T, LOP, AV).split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };
  const steps: TraceStep[] = [];
  const mem: Slot[] = [];
  const screen: string[] = [];

  const declare = (name: string, type: string, bytes: number, value = '?'): void => {
    mem.push({ name, type, bytes, value });
  };
  const setVal = (name: string, value: string): void => {
    const s = mem.find((m) => m.name === name);
    if (!s) throw new Error(name);
    s.value = value;
  };
  const valOf = (name: string): string => {
    const s = mem.find((m) => m.name === name);
    if (!s) throw new Error(name);
    return s.value;
  };
  const last = (): TraceStep => steps[steps.length - 1];

  /** written: ô vừa ghi; read: ô vừa đọc; bad: ô giữ giá trị sai. */
  const snap = (
    line: number | number[],
    description: string,
    mark: { written?: string[]; read?: string[]; bad?: string[] } = {},
  ): void => {
    const stateOf = (m: Slot): CellState => {
      if (mark.bad?.includes(m.name)) return 'highlight';
      if (mark.written?.includes(m.name)) return 'swap';
      if (mark.read?.includes(m.name)) return 'compare';
      return m.value === '?' ? 'muted' : 'default';
    };
    // Mỗi cột là một ô nhớ; cột chưa khai báo để trống cho bố cục không nhảy.
    const slot = (nm: string): Slot | undefined => mem.find((m) => m.name === nm);
    const row = (label: string, pick: (m: Slot) => string, value = false) => ({
      label,
      cells: ALL.map((nm) => {
        const m = slot(nm);
        if (!m) return { value: '', state: 'muted' as CellState };
        return { value: pick(m), state: value ? stateOf(m) : ('default' as CellState) };
      }),
    });
    const board: BoardView = {
      rows: [
        row('kiểu', (m) => m.type),
        row('byte', (m) => String(m.bytes)),
        row('giá trị', (m) => m.value, true),
      ],
      colLabels: ALL,
      caption:
        screen.length > 0
          ? `Màn hình: ${screen.join(' | ')}`
          : 'Mỗi cột là một ô nhớ của một biến',
    };
    const variables: Record<string, string> = {};
    for (const m of mem) variables[m.name] = m.value;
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

  declare('tuoi', 'int', 4);
  snap(
    L('int tuoi;'),
    'Khai báo int tuoi: máy dành một ô nhớ 4 byte cho số nguyên tên là tuoi. ' +
      'Ô chưa được gán nên đang chứa số rác, ta ghi là dấu ?.',
    { written: ['tuoi'] },
  );
  declare('diem', 'double', 8);
  snap(
    L('double diem;'),
    'Khai báo double diem: ô 8 byte để chứa số thực, tức số có phần thập phân như 8.75.',
    { written: ['diem'] },
  );
  declare('lop', 'char', 1);
  snap(
    L('char lop;'),
    'Khai báo char lop: ô chỉ 1 byte, chứa đúng một ký tự như A hay 7.',
    { written: ['lop'] },
  );

  const cinLine = L('cin >> tuoi');
  setVal('tuoi', String(T));
  snap(
    cinLine,
    `Người dùng gõ ${T} 8.75 ${LOP}. Lệnh cin đọc từ trái sang phải: số đầu tiên ${T} vào tuoi.`,
    { written: ['tuoi'] },
  );
  setVal('diem', '8.75');
  snap(
    cinLine,
    'cin bỏ qua dấu cách rồi đọc tiếp 8.75 vào diem. Vì diem là double nên giữ được cả phần .75.',
    { written: ['diem'] },
  );
  // Điểm dừng: cin đọc số thực (nhiễu: cắt phần lẻ, làm tròn, đọc cả phần sau).
  {
    const d = valOf('diem');
    const num = Number(d);
    askNext(
      last(),
      `Người dùng gõ \`${valOf('tuoi')} ${d} ${LOP}\`, \`tuoi\` đã nhận ${valOf('tuoi')}. ` +
        'cin đọc tiếp vào ' +
        '`diem` (kiểu `double`). Sau đó `diem` bằng mấy?',
      d,
      [String(Math.trunc(num)), String(Math.round(num)), `${d} ${LOP}`],
      3,
      `double chứa được số có phần thập phân nên giữ nguyên ${d}. cin dừng ở ` +
        'dấu cách, phần sau để dành cho biến kế tiếp.',
    );
  }
  setVal('lop', LOP);
  snap(
    cinLine,
    `Cuối cùng cin đọc ký tự ${LOP} vào lop. Cả ba ô đã có giá trị thật, không còn số rác.`,
    { written: ['lop'] },
  );

  snap(
    L('tuoi = tuoi + 1;'),
    `Lệnh gán chạy vế phải trước: đọc tuoi đang là ${T}, cộng 1 được ${T + 1}.`,
    { read: ['tuoi'] },
  );
  // Điểm dừng: lệnh gán tự tham chiếu (nhiễu: hiểu = là "bằng nhau").
  {
    const t = Number(valOf('tuoi'));
    askNext(
      last(),
      `\`tuoi\` đang là ${t}. Lệnh \`tuoi = tuoi + 1;\` sắp chạy. ` +
        'Máy làm gì trước tiên?',
      `Tính vế phải: ${t} + 1 = ${t + 1}`,
      [
        `Báo sai vì ${t} không bằng ${t} + 1`,
        'Ghi 1 vào tuoi',
        `Ghi ${t} vào tuoi rồi dừng`,
      ],
      1,
      'Dấu = trong C++ là phép gán: tính vế phải trước rồi ghi kết quả vào biến ' +
        'bên trái. Nó không phải câu hỏi "có bằng nhau không".',
    );
  }
  setVal('tuoi', String(T + 1));
  snap(
    L('tuoi = tuoi + 1;'),
    `Rồi mới ghi ${T + 1} vào ô tuoi, giá trị cũ ${T} bị ghi đè. Dấu = là gán, ` +
      'không phải "bằng nhau".',
    { written: ['tuoi'] },
  );

  declare('a', 'int', 4, String(AV));
  snap(
    L('int a = '),
    `Tạo ô int a chứa ${full(AV)}. Vẫn hợp lệ vì int chứa được tới 2147483647, ` +
      'khoảng 2,1 tỉ.',
    { written: ['a'] },
  );
  if (overflow) {
    snap(
      L('int tongInt = a + a;'),
      `Tính a + a: đúng ra là ${full(SUM)}. Nhưng a là int nên phép cộng ` +
        `cũng làm bằng int, mà ${short(SUM)} > 2147483647.`,
      { read: ['a'] },
    );
    declare('tongInt', 'int', 4, String(tongInt));
    snap(
      L('int tongInt = a + a;'),
      `Kết quả không vừa 4 byte nên bị tràn số: tongInt nhận ${tongInt}, một số âm sai hẳn. ` +
        'Máy không hề báo lỗi, đó là chỗ nguy hiểm.',
      { bad: ['tongInt'] },
    );
    // Điểm dừng: tràn số int. Tràn int có dấu là hành vi không xác định nên chỉ hỏi
    // định tính "có còn đúng không", không bắt tính ra con số cụ thể.
    const coDung = 'Có, máy tự đổi sang kiểu rộng hơn cho vừa';
    const khongDung = 'Không: int không chứa nổi nên tongInt ra số sai';
    askNext(
      last(),
      `\`a = ${AV}\` (int). Phép \`a + a\` đúng ra là ${SUM}, lớn hơn ` +
        `$2^{31} - 1 = ${INT_MAX}$. \`tongInt\` có giữ đúng ${SUM} không?`,
      khongDung,
      [coDung, khongDung, 'Có, vì a vẫn nằm trong sức chứa của int'],
      2,
      'Đây là tràn số: kết quả vượt sức chứa của int nên tongInt bị sai. Chuẩn C++ ' +
        `không hứa sẽ ra số nào; trên máy thường dùng nó ra ${tongInt}. Máy không báo ` +
        'lỗi nên em phải tự chọn long long.',
    );
  } else {
    // Dữ liệu của em đủ nhỏ: a + a vẫn vừa int, không có tràn số để xem.
    snap(
      L('int tongInt = a + a;'),
      `Tính a + a = ${SUM}. a là int nên phép cộng cũng làm bằng int; ` +
        `${SUM} không vượt 2147483647 nên vẫn vừa ô 4 byte.`,
      { read: ['a'] },
    );
    declare('tongInt', 'int', 4, String(tongInt));
    snap(
      L('int tongInt = a + a;'),
      `tongInt nhận đúng ${SUM}, lần này không tràn. int chỉ tràn khi kết quả vượt ` +
        '2147483647: thử nhập a từ 1073741824 trở lên để thấy.',
      { written: ['tongInt'] },
    );
    // Điểm dừng: không tràn (nhiễu: nghĩ cộng hai int lúc nào cũng tràn).
    askNext(
      last(),
      `\`a = ${AV}\` (int). Phép \`a + a\` đúng ra là ${SUM}; int chứa được tới ` +
        `$2^{31} - 1 = ${INT_MAX}$. \`tongInt\` có giữ đúng ${SUM} không?`,
      `Có, vì ${SUM} vẫn nằm trong sức chứa của int`,
      ['Không: cộng hai số int lúc nào cũng tràn', 'Không: phải dùng long long mới cộng được'],
      1,
      `${SUM} không vượt ${INT_MAX} nên vừa ô int, kết quả đúng. Tràn số chỉ xảy ra ` +
        'khi kết quả vượt sức chứa của kiểu.',
    );
  }

  declare('x', 'long long', 8, String(AV));
  snap(
    L('long long x = '),
    `Làm lại với long long: ô x cũng chứa ${short(AV)} nhưng rộng 8 byte, chứa được tới ` +
      'khoảng 9,2 × 10¹⁸.',
    { written: ['x'] },
  );
  declare('tongLL', 'long long', 8, String(SUM));
  snap(
    L('long long tongLL = x + x;'),
    `x + x = ${AV} + ${AV} = ${SUM}. Phép cộng làm bằng long long nên ` +
      `vừa ô, tongLL nhận đúng ${short(SUM)}.`,
    { read: ['x'], written: ['tongLL'] },
  );

  screen.push(`${T + 1} 8.75 ${LOP}`);
  snap(
    L('cout << tuoi'),
    'cout in lần lượt tuoi, dấu cách, diem, dấu cách, lop rồi xuống dòng: ' +
      `màn hình hiện ${T + 1} 8.75 ${LOP}.`,
    { read: ['tuoi', 'diem', 'lop'] },
  );
  // Điểm dừng: dòng in đầu tiên (nhiễu: quên tuoi đã đổi, quên dấu cách, in tên biến).
  {
    const tu = valOf('tuoi');
    const di = valOf('diem');
    const lo = valOf('lop');
    askNext(
      last(),
      'Lệnh `cout << tuoi << " " << diem << " " << lop` sắp chạy. ' +
        'Dòng nào được in ra?',
      screen[screen.length - 1],
      [
        `${Number(tu) - 1} ${di} ${lo}`,
        `${tu}${di}${lo}`,
        'tuoi diem lop',
      ],
      0,
      `In giá trị hiện tại của từng biến: tuoi đã được tăng lên ${tu}. ` +
        'Các chuỗi " " nằm giữa mới tạo ra dấu cách.',
    );
  }
  screen.push(String(tongInt));
  snap(
    L('cout << tongInt'),
    overflow
      ? `In tongInt: ra ${tongInt}. Cộng hai số dương mà ra số âm là dấu hiệu chắc chắn của tràn số.`
      : `In tongInt: ra ${tongInt}, đúng vì lần này kết quả vừa int.`,
    overflow ? { bad: ['tongInt'] } : { read: ['tongInt'] },
  );
  screen.push(String(SUM));
  snap(
    L('cout << tongLL'),
    `In tongLL: ra ${SUM}, đúng. Bài học: tổng hay tích có thể vượt 2 tỉ thì dùng long long.`,
    { read: ['tongLL'] },
  );
  snap(
    L('return 0;'),
    'Chương trình kết thúc. Tổng kết: int 4 byte (tới khoảng 2,1 tỉ), long long 8 byte, ' +
      'double 8 byte cho số thực, char 1 byte cho một ký tự.',
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'variables-io',
  title: 'Biến, kiểu dữ liệu và nhập xuất',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  input,
  codeFor: (data) =>
    makeCode(
      inputInt(data, 'tuoi', SAMPLE_TUOI),
      inputText(data, 'lop', SAMPLE_LOP),
      inputInt(data, 'a', SAMPLE_A),
    ),
  buildTrace,
};

export default viz;
