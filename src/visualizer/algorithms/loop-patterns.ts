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
import { inputList } from '../customInput';

/** Dãy vào mẫu, đọc dần từng số; không lưu vào mảng. */
const SAMPLE = [3, -1, 4, 8, -6];

/** Ô nhập "Dữ liệu của em": dãy số gõ vào cin (n là số lượng số của dãy). */
const input: VizInputSpec = {
  fields: [
    {
      id: 'a',
      label: 'Dãy số gõ vào (n là số lượng số)',
      kind: 'int-list',
      default: SAMPLE,
      min: -99,
      max: 99,
      rangeWhy: 'để các ô của bảng vừa màn hình',
      minLength: 1,
      maxLength: 8,
      lengthWhy: 'vì mỗi số là một cột của bảng, nhiều hơn thì không vừa màn hình',
      // Dòng `cin >> n` trong code tự lấy n là số lượng số, nên ô chỉ nhận dãy.
      hint:
        'Chỉ gõ dãy số, không gõ n: n là số lượng số em gõ. ' +
        '1 đến 8 số từ -99 đến 99, cách nhau bằng dấu cách hoặc dấu phẩy.',
    },
  ],
};

/** Mã C++ với dãy vào cho trước (dữ liệu mẫu hoặc dữ liệu của em). */
const makeCode = (arr: readonly number[]): string => `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;                    // gõ: ${arr.length}
    int cnt = 0;                 // đếm số chẵn
    long long sum = 0;           // tổng
    long long mn = 0;            // nhỏ nhất
    for (int i = 0; i < n; i++) {
        long long a;
        cin >> a;                // gõ: ${arr.join(' ')}
        sum += a;
        if (a % 2 == 0) cnt++;
        if (i == 0 || a < mn) mn = a;
    }
    cout << cnt << " " << sum << " " << mn << "\\n";
    return 0;
}`;

const code = makeCode(SAMPLE);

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
  const INPUT = inputList(data, 'a', SAMPLE);
  const lines = makeCode(INPUT).split('\n');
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

  /** Bước vừa chụp; chỉ trả về khi bước liền trước chưa có câu hỏi. */
  const askable = (): TraceStep | null =>
    steps.length >= 2 && !steps[steps.length - 2].predict ? steps[steps.length - 1] : null;
  let askedNegSum = false;
  let askedNegEven = false;
  let askedKeepMn = false;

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
    // Điểm dừng: lần đầu cộng số âm (nhiễu: bỏ dấu trừ, gán thay vì cộng).
    const stSum = askable();
    if (!askedNegSum && a < 0 && stSum) {
      askedNegSum = true;
      askNext(
        stSum,
        `\`sum = ${oldSum}\`, vừa đọc \`a = ${a}\`. Sau lệnh \`sum += a;\` thì ` +
          '`sum` bằng mấy?',
        String(sum),
        [String(oldSum - a), String(a), String(oldSum)],
        1,
        `sum += a nghĩa là sum = sum + a. Cộng một số âm là trừ đi: ` +
          `${oldSum} + (${a}) = ${sum}.`,
      );
    }
    const even = a % 2 === 0;
    const oldCnt = cnt;
    if (even) cnt++;
    hist.cnt[i] = String(cnt);
    snap(
      L('if (a % 2 == 0)'),
      even
        ? `${a} % 2 = 0 nên ${a} là số chẵn, cnt tăng lên ${cnt}.`
        : `${a} % 2 = ${a % 2} ≠ 0 nên ${a} là số lẻ, cnt giữ nguyên ${cnt}.`,
      'cnt',
    );
    // Điểm dừng: lần đầu gặp số âm chẵn (nhiễu: nghĩ số âm không chẵn được).
    const stCnt = askable();
    if (!askedNegEven && a < 0 && even && stCnt) {
      askedNegEven = true;
      askNext(
        stCnt,
        `\`cnt = ${oldCnt}\`, vừa đọc \`a = ${a}\`. Sau dòng ` +
          '`if (a % 2 == 0) cnt++;` thì `cnt` bằng mấy?',
        String(cnt),
        [String(oldCnt), '1'],
        2,
        `${a} % 2 = 0 vì ${a} = (${a / 2}) × 2 + 0. Số âm vẫn có thể chẵn, ` +
          `nên cnt tăng từ ${oldCnt} lên ${cnt}.`,
      );
    }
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
    const stMn = askable();
    if (i === 0 && stMn && a !== oldMn) {
      // Điểm dừng: số đầu tiên (nhiễu: bỏ qua i == 0, so a với mn = 0 ban đầu).
      // Số đầu bằng đúng giá trị tạm 0 thì mọi cách hiểu đều ra 0 nên không hỏi.
      askNext(
        stMn,
        `\`i = ${i}\`, \`a = ${a}\`, \`mn\` đang là ${oldMn}. Sau dòng ` +
          '`if (i == 0 || a < mn) mn = a;` thì `mn` bằng mấy?',
        `${mn}, vì i == 0 đúng`,
        // Nhiễu thứ hai: đúng số nhưng sai lý do (so a với mn tạm thời); chỉ dùng
        // khi a < mn thật sự sai, để không có hai lựa chọn cùng đúng.
        // Số đầu âm thì "a < mn sai" là phép so sánh sai hiển nhiên; thay bằng nhiễu
        // nhầm rằng mn giữ giá trị tạm.
        a < oldMn
          ? [`${oldMn}, vì mn đã có giá trị ${oldMn} từ trước`]
          : [`${oldMn}, vì ${a} < ${oldMn} sai`, `${a}, vì ${a} < ${oldMn} đúng`],
        1,
        `i == 0 đúng nên cả điều kiện đúng (|| chỉ cần một vế đúng), mn = ${a}. ` +
          'Nhờ vậy giá trị tạm 0 không bao giờ được so sánh.',
      );
    } else if (!askedKeepMn && i > 0 && mn === oldMn && a !== oldMn && stMn) {
      // Điểm dừng: lần đầu mn giữ nguyên (nhiễu: cứ gán mn = a, nhầm sang max).
      askedKeepMn = true;
      askNext(
        stMn,
        `\`i = ${i}\`, \`a = ${a}\`, \`mn = ${oldMn}\`. Sau dòng ` +
          '`if (i == 0 || a < mn) mn = a;` thì `mn` bằng mấy?',
        String(mn),
        [String(a), String(Math.abs(oldMn)), String(a + oldMn)],
        0,
        `i == 0 sai và ${a} < ${oldMn} cũng sai, nên lệnh mn = a không chạy. ` +
          `mn giữ nguyên ${oldMn}.`,
      );
    }
  }

  snap(
    L('for (int i = 0'),
    `i tăng lên ${N}, điều kiện i < ${N} sai nên thoát vòng for. Mỗi số chỉ được đọc ` +
      'đúng một lần mà ba việc đếm, cộng, tìm min đều xong.',
  );
  snap(
    L('cout << cnt'),
    `In ra: ${cnt} ${sum} ${mn}. ` +
      (cnt > 0
        ? `Có ${cnt} số chẵn (${INPUT.filter((v) => v % 2 === 0).join(', ')})`
        : 'Không có số chẵn nào') +
      `, tổng là ${sum}, số nhỏ nhất là ${mn}.`,
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'loop-patterns',
  title: 'Mẫu vòng lặp: đếm, tổng, nhỏ nhất',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  input,
  codeFor: (data) => makeCode(inputList(data, 'a', SAMPLE)),
  buildTrace,
};

export default viz;
