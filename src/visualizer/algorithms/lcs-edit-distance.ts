import type {
  AlgorithmVisualization,
  BoardRow,
  BoardView,
  CellState,
  StructureView,
  TraceStep,
} from '../types';
import type { VizInputSpec, VizInputValues } from '../types';
import { EMPTY_GRAPH } from '../types';
import { TEXT_ALPHABET, inputText } from '../customInput';

const code = `string a, b;   // a = "BDCABA" (hàng), b = "ABCBDAB" (cột)
int dp[N][N];   // dp[i][j] = LCS của a[0..i-1] và b[0..j-1]

int lcs() {
    int n = a.size(), m = b.size();
    for (int i = 0; i <= n; i++) dp[i][0] = 0;
    for (int j = 0; j <= m; j++) dp[0][j] = 0;
    for (int i = 1; i <= n; i++)
        for (int j = 1; j <= m; j++) {
            if (a[i - 1] == b[j - 1])
                dp[i][j] = dp[i - 1][j - 1] + 1;
            else
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1]);
        }
    return dp[n][m];
}

string traceBack() {
    int i = a.size(), j = b.size();
    string res;
    while (i > 0 && j > 0) {
        if (a[i - 1] == b[j - 1]) {
            res += a[i - 1];
            i--, j--;
        } else if (dp[i - 1][j] >= dp[i][j - 1]) i--;
        else j--;
    }
    reverse(res.begin(), res.end());
    return res;
}
// Khoảng cách sửa xâu: dp[i][0] = i, dp[0][j] = j; khớp thì lấy dp[i-1][j-1],
// không khớp thì 1 + min(dp[i-1][j-1], dp[i-1][j], dp[i][j-1]) (thay, xóa, thêm).`;

const SAMPLE_A = 'BDCABA';
const SAMPLE_B = 'ABCBDAB';

const CHARS = {
  ...TEXT_ALPHABET.alnum,
  why: 'vì mỗi ký tự làm nhãn cho một hàng hoặc một cột, dấu cách hay ký hiệu thì khó nhìn ra',
};

/** Ô nhập "Dữ liệu của em": hai xâu cần tìm xâu con chung dài nhất. */
const input: VizInputSpec = {
  fields: [
    {
      id: 'a',
      label: 'Xâu a (mỗi ký tự một hàng)',
      kind: 'text',
      default: SAMPLE_A,
      minLength: 1,
      maxLength: 7,
      lengthWhy:
        'vì mỗi ký tự của a là một hàng, bảng quá 8 hàng (tính cả hàng ∅ của xâu rỗng) thì không vừa màn hình',
      alphabet: CHARS,
      hint: '1 đến 7 chữ cái không dấu hoặc chữ số, viết liền; phân biệt hoa thường.',
    },
    {
      id: 'b',
      label: 'Xâu b (mỗi ký tự một cột)',
      kind: 'text',
      default: SAMPLE_B,
      minLength: 1,
      maxLength: 9,
      lengthWhy:
        'vì mỗi ký tự của b là một cột, quá 10 cột (tính cả cột ∅ của xâu rỗng) thì bảng không vừa màn hình',
      alphabet: CHARS,
      hint: '1 đến 9 ký tự.',
    },
  ],
};

/** Khung code khi chạy với dữ liệu của em: dòng chú thích đầu ghi đúng hai xâu đã nhập. */
function codeFor(data: VizInputValues): string {
  const a = inputText(data, 'a', SAMPLE_A);
  const b = inputText(data, 'b', SAMPLE_B);
  return code
    .replace(`a = "${SAMPLE_A}"`, `a = "${a}"`)
    .replace(`b = "${SAMPLE_B}"`, `b = "${b}"`);
}

/**
 * Gắn câu "đoán bước kế" vào bước vừa chụp (bước cuối của `steps`). Đáp án
 * đúng được chèn ở vị trí `pos` giữa các lựa chọn nhiễu đã lọc trùng. Bỏ qua
 * (trả về false) nếu đây là bước đầu, bước liền trước đã có câu hỏi, hoặc còn
 * dưới 2 lựa chọn.
 */
function attachPredict(
  steps: TraceStep[],
  prompt: string,
  correct: string,
  wrong: string[],
  pos: number,
  explain?: string,
): boolean {
  const k = steps.length - 1;
  if (k <= 0 || steps[k - 1].predict) return false;
  const choices = wrong
    .filter((w, i) => w !== correct && wrong.indexOf(w) === i)
    .slice(0, 3);
  choices.splice(Math.min(pos, choices.length), 0, correct);
  if (choices.length < 2) return false;
  steps[k].predict = { prompt, choices, answer: choices.indexOf(correct), explain };
  return true;
}

function buildTrace(data?: VizInputValues): TraceStep[] {
  const SA = inputText(data, 'a', SAMPLE_A);
  const SB = inputText(data, 'b', SAMPLE_B);
  // Đánh dấu sự kiện đã hỏi để chọn điểm dừng "đoán bước kế".
  let askedMatch = false;
  let askedMiss = false;
  let askedUp = false;
  let askedLeft = false;
  let askedDiag = false;
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };

  const n = SA.length;
  const m = SB.length;
  // -1: ô chưa tính
  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    new Array<number>(m + 1).fill(-1),
  );
  const steps: TraceStep[] = [];
  let mark: Record<string, CellState> = {};
  let res: string[] = [];
  const key = (i: number, j: number): string => `${i},${j}`;

  const board = (): BoardView => {
    const rows: BoardRow[] = [];
    for (let i = 0; i <= n; i++) {
      rows.push({
        label: i === 0 ? '∅' : SA[i - 1],
        cells: dp[i].map((v, j) => ({
          value: v < 0 ? '' : String(v),
          state: mark[key(i, j)] ?? 'default',
        })),
      });
    }
    return {
      rows,
      colLabels: ['∅', ...SB.split('')],
      caption: `Hàng: a = "${SA}", cột: b = "${SB}"; ô (i, j) là dp[i][j]`,
    };
  };

  const structs = (): StructureView[] =>
    res.length === 0
      ? []
      : [
          {
            kind: 'array',
            title: 'res (đang ghép ngược)',
            items: res.map((c, k) => ({
              label: String(k),
              value: c,
              state: k === res.length - 1 ? 'new' : 'default',
            })),
          },
        ];

  const snap = (
    line: number | number[],
    description: string,
    variables: Record<string, string>,
  ): void => {
    steps.push({
      line: Array.isArray(line) ? [...line] : line,
      description,
      nodes: {},
      edges: {},
      structures: structs(),
      variables: { ...variables },
      board: board(),
    });
  };

  // ---- Khởi tạo hàng 0 và cột 0 ----
  for (let i = 0; i <= n; i++) dp[i][0] = 0;
  for (let j = 0; j <= m; j++) dp[0][j] = 0;
  mark = {};
  for (let i = 0; i <= n; i++) mark[key(i, 0)] = 'swap';
  for (let j = 0; j <= m; j++) mark[key(0, j)] = 'swap';
  snap(
    [L('dp[i][0] = 0'), L('dp[0][j] = 0')],
    `So "${SA}" (${n} ký tự) với "${SB}" (${m} ký tự). Hàng 0 và cột 0 bằng 0, ` +
      'vì xâu rỗng không có ký tự chung nào với xâu khác. Mô phỏng này chỉ chạy LCS; ' +
      'khoảng cách sửa xâu điền cùng kiểu bảng, chỉ khác công thức ở hai dòng chú thích cuối code.',
    { n: String(n), m: String(m) },
  );

  // ---- Điền bảng theo từng hàng ----
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const ca = SA[i - 1];
      const cb = SB[j - 1];
      mark = {};
      let desc: string;
      let line: number;
      if (ca === cb) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
        mark[key(i - 1, j - 1)] = 'highlight';
        line = L('dp[i][j] = dp[i - 1][j - 1] + 1');
        desc =
          `i = ${i}, j = ${j}: a[${i - 1}] = '${ca}' trùng b[${j - 1}] = '${cb}', nên ghép ` +
          `cặp này vào LCS của hai tiền tố ngắn hơn ở ô chéo. Vậy dp[${i}][${j}] = ` +
          `dp[${i - 1}][${j - 1}] + 1 = ${dp[i][j]}.`;
      } else {
        const up = dp[i - 1][j];
        const left = dp[i][j - 1];
        dp[i][j] = Math.max(up, left);
        mark[key(i - 1, j)] = 'compare';
        mark[key(i, j - 1)] = 'compare';
        line = L('max(dp[i - 1][j], dp[i][j - 1])');
        desc =
          `i = ${i}, j = ${j}: '${ca}' ≠ '${cb}' nên hai ký tự cuối không cùng nằm trong ` +
          `LCS. Bỏ bớt một trong hai rồi lấy số lớn hơn giữa ô trên (${up}) và ô trái ` +
          `(${left}), được ${dp[i][j]}.`;
      }
      mark[key(i, j)] = ca === cb ? 'selected' : 'swap';
      snap(line, desc, {
        i: String(i),
        j: String(j),
        'a[i-1]': ca,
        'b[j-1]': cb,
        'dp[i][j]': String(dp[i][j]),
      });
      const up = dp[i - 1][j];
      const left = dp[i][j - 1];
      const diag = dp[i - 1][j - 1];
      const prompt =
        `Ô kế tiếp là \`dp[${i}][${j}]\`: xét ký tự thứ ${i} của a và ký tự thứ ${j} của b ` +
        `(đếm từ 1, trong code là \`a[${i - 1}]\` và \`b[${j - 1}]\`). Hai ký tự là ` +
        `'${ca}' và '${cb}'. \`dp[${i}][${j}]\` bằng mấy?`;
      // Ô khớp mà ô trên/trái đã bằng ô chéo + 1: dễ nhầm cộng 1 vào max.
      if (ca === cb && !askedMatch && Math.max(up, left) > diag) {
        askedMatch = attachPredict(
          steps,
          prompt,
          String(dp[i][j]),
          [String(Math.max(up, left) + 1), String(diag), String(Math.max(up, left, diag) + 2)],
          1,
          `Ký tự trùng nên lấy ô chéo cộng 1: ${diag} + 1 = ${dp[i][j]}.`,
        );
      } else if (ca !== cb && !askedMiss && up !== left && Math.max(up, left) >= 2) {
        askedMiss = attachPredict(
          steps,
          prompt,
          String(dp[i][j]),
          [String(diag + 1), String(Math.min(up, left)), String(Math.max(up, left) + 1)],
          2,
          `Ký tự khác nên lấy max(ô trên ${up}, ô trái ${left}) = ${dp[i][j]}.`,
        );
      }
    }
  }

  // ---- Kết quả độ dài ----
  mark = { [key(n, m)]: 'highlight' };
  snap(
    L('return dp[n][m]'),
    `Bảng đã đầy. Ô góc dưới phải dp[${n}][${m}] = ${dp[n][m]} là độ dài LCS của hai xâu.`,
    { 'dp[n][m]': String(dp[n][m]) },
  );

  // ---- Truy vết ngược ----
  const path: Record<string, CellState> = {};
  let i = n;
  let j = m;
  res = [];
  const showPath = (cur: string): void => {
    mark = { ...path };
    mark[cur] = 'active';
  };
  showPath(key(i, j));
  snap(
    L('int i = a.size(), j = b.size();'),
    `Truy vết từ ô (${n}, ${m}) ngược về góc trên trái, mỗi bước đi theo đúng ô đã ` +
      'sinh ra giá trị hiện tại.',
    { i: String(i), j: String(j), res: '""' },
  );
  while (i > 0 && j > 0) {
    const ca = SA[i - 1];
    const cb = SB[j - 1];
    const fromI = i;
    const fromJ = j;
    let desc: string;
    let line: number;
    if (ca === cb) {
      path[key(i, j)] = 'selected';
      res.push(ca);
      i--;
      j--;
      line = L('res += a[i - 1]');
      desc =
        `Ô (${fromI}, ${fromJ}): '${ca}' = '${cb}' nên ký tự '${ca}' thuộc LCS. Thêm vào res ` +
        `và đi chéo lên (${i}, ${j}).`;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      path[key(i, j)] = 'window';
      line = L('dp[i - 1][j] >= dp[i][j - 1]');
      desc =
        `Ô (${fromI}, ${fromJ}): '${ca}' ≠ '${cb}'. Giá trị ${dp[i][j]} lấy từ ô trên vì ` +
        `dp[${i - 1}][${j}] = ${dp[i - 1][j]} ≥ ô trái ${dp[i][j - 1]}, nên bỏ '${ca}' (i--).`;
      i--;
    } else {
      path[key(i, j)] = 'window';
      line = L('else j--;');
      desc =
        `Ô (${fromI}, ${fromJ}): '${ca}' ≠ '${cb}'. Ô trái dp[${i}][${j - 1}] = ` +
        `${dp[i][j - 1]} lớn hơn ô trên ${dp[i - 1][j]}, nên bỏ '${cb}' (j--).`;
      j--;
    }
    showPath(key(i, j));
    snap(line, desc, {
      i: String(i),
      j: String(j),
      res: `"${res.join('')}"`,
    });
    const dirChoices = [
      'Lên ô trên (i--)',
      'Sang ô trái (j--)',
      `Chéo lên, thêm '${ca}' vào res`,
    ];
    if (ca === cb && !askedDiag && askedUp) {
      askedDiag = attachPredict(
        steps,
        `Đang ở ô (${fromI}, ${fromJ}). Bước truy vết kế tiếp đi hướng nào?`,
        dirChoices[2],
        [dirChoices[0], dirChoices[1], `Chéo lên, không thêm ký tự`],
        1,
        `Ký tự thứ ${fromI} của a và ký tự thứ ${fromJ} của b đều là '${ca}' nên ký tự này thuộc LCS: thêm vào res rồi đi chéo.`,
      );
    }
    if (ca !== cb) {
      const goUp = i < fromI;
      if (goUp ? !askedUp : !askedLeft) {
        const choices = dirChoices;
        const ok = attachPredict(
          steps,
          `Đang ở ô (${fromI}, ${fromJ}). Bước truy vết kế tiếp đi hướng nào?`,
          choices[goUp ? 0 : 1],
          choices,
          goUp ? 2 : 0,
          `'${ca}' ≠ '${cb}'; ô trên = ${dp[fromI - 1][fromJ]}, ô trái = ${dp[fromI][fromJ - 1]}, ` +
            'code đi lên khi ô trên ≥ ô trái.',
        );
        if (goUp) askedUp = ok;
        else askedLeft = ok;
      }
    }
  }
  const ans = [...res].reverse().join('');
  mark = { ...path };
  snap(
    L('reverse(res.begin()'),
    ans.length > 0
      ? `Chạm biên (i = ${i}, j = ${j}) nên dừng. res được ghép từ cuối về đầu ("${res.join('')}"), ` +
        `đảo ngược lại được LCS là "${ans}", dài ${ans.length}, đúng bằng dp[${n}][${m}]. Các ô ` +
        'được chọn trên đường đi là chỗ hai ký tự khớp nhau.'
      : `Chạm biên (i = ${i}, j = ${j}) nên dừng. Trên đường đi không có ô nào khớp nên res ` +
        `rỗng: hai xâu không có ký tự chung, LCS dài 0, đúng bằng dp[${n}][${m}].`,
    { res: `"${ans}"`, 'dp[n][m]': String(dp[n][m]) },
  );
  return steps;
}

const lcsEditDistance: AlgorithmVisualization = {
  id: 'lcs-edit-distance',
  title: 'Xâu con chung dài nhất: chỉ minh hoạ LCS',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  input,
  codeFor,
  buildTrace,
};

export default lcsEditDistance;
