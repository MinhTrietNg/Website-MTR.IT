import type {
  AlgorithmVisualization,
  BoardView,
  CellState,
  TraceStep,
} from '../types';
import { EMPTY_GRAPH } from '../types';

const code = `// Đoạn con dài nhất có tổng <= S, mọi a[i] > 0
int longestWindow(const vector<int>& a, long long S) {
    int n = a.size();
    long long sum = 0;           // tổng cửa sổ [l, r]
    int best = 0, bestL = 0;
    int l = 0;
    for (int r = 0; r < n; r++) {
        sum += a[r];             // mở rộng sang phải
        while (sum > S) {        // vượt S: co từ trái
            sum -= a[l];
            l++;
        }
        // lúc này [l, r] là đoạn dài nhất kết thúc tại r
        if (r - l + 1 > best) {
            best = r - l + 1;
            bestL = l;
        }
    }
    // đáp án: đoạn [bestL, bestL + best - 1]
    return best;
}`;

const A = [2, 1, 3, 2, 4, 1, 1, 3, 2, 1];
const S = 7;

/**
 * Gắn câu "đoán bước kế" vào bước vừa chụp (bước cuối của `steps`). Đáp án
 * đúng được chèn ở vị trí `pos` giữa các lựa chọn nhiễu đã lọc trùng. Bỏ qua
 * nếu đây là bước đầu, bước liền trước đã có câu hỏi, hoặc còn dưới 2 lựa chọn.
 */
function attachPredict(
  steps: TraceStep[],
  prompt: string,
  correct: string,
  wrong: string[],
  pos: number,
  explain?: string,
): void {
  const k = steps.length - 1;
  if (k <= 0 || steps[k - 1].predict) return;
  const choices = wrong
    .filter((w, i) => w !== correct && wrong.indexOf(w) === i)
    .slice(0, 3);
  choices.splice(Math.min(pos, choices.length), 0, correct);
  if (choices.length < 2) return;
  steps[k].predict = { prompt, choices, answer: choices.indexOf(correct), explain };
}

function buildTrace(): TraceStep[] {
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };
  const steps: TraceStep[] = [];
  const n = A.length;
  let l = 0;
  let r = -1;
  let sum = 0;
  let best = 0;
  let bestL = 0;

  // Vẽ bảng: hàng a (cửa sổ + con trỏ) và hàng đoạn tốt nhất
  const snap = (
    line: number | number[],
    description: string,
    mark: Record<number, CellState> = {},
    bestState: CellState = 'selected',
  ): void => {
    const cells = A.map((v, k) => {
      let state: CellState = 'default';
      if (k < l) state = 'muted';
      else if (k <= r) state = 'window';
      if (mark[k] !== undefined) state = mark[k];
      return { value: String(v), state };
    });
    const pointers = [{ index: l, label: 'l' }];
    if (r >= 0) pointers.push({ index: r, label: 'r' });
    const bestCells = A.map((v, k) =>
      best > 0 && k >= bestL && k < bestL + best
        ? { value: String(v), state: bestState }
        : { value: '', state: 'default' as CellState },
    );
    const board: BoardView = {
      rows: [
        { label: 'a', cells, pointers },
        { label: 'tốt nhất', cells: bestCells },
      ],
      colLabels: A.map((_, k) => String(k)),
      caption: `S = ${S} · tổng cửa sổ sum = ${sum}${
        r >= 0 ? ` (đoạn [${l}, ${r}])` : ''
      }`,
    };
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures: [],
      variables: {
        l: String(l),
        r: r >= 0 ? String(r) : '-',
        sum: String(sum),
        best: String(best),
        bestL: String(bestL),
      },
      board: JSON.parse(JSON.stringify(board)) as BoardView,
    });
  };

  snap(
    [L('long long sum = 0'), L('int l = 0')],
    `Dãy có ${n} số dương, cần đoạn con liên tiếp dài nhất có tổng không vượt S = ${S}. ` +
      'Cửa sổ ban đầu rỗng: l = 0, sum = 0, best = 0.',
  );

  for (r = 0; r < n; r++) {
    sum += A[r];
    snap(
      L('sum += a[r]'),
      `r tiến tới ${r}, đưa a[${r}] = ${A[r]} vào cửa sổ: sum = ${sum}. ` +
        (sum > S
          ? `Vì ${sum} > ${S} nên cửa sổ [${l}, ${r}] không hợp lệ, phải co lại.`
          : `Vì ${sum} ≤ ${S} nên cửa sổ [${l}, ${r}] vẫn hợp lệ.`),
      { [r]: 'active' },
    );
    // Câu hỏi ở r = 3, 7: sum sau khi đưa a[r] vào cửa sổ.
    if (r === 3 || r === 7) {
      attachPredict(
        steps,
        `r tiến tới ${r}. Sau \`sum += a[r]\`, \`sum\` bằng bao nhiêu?`,
        String(sum),
        [String(A[r]), String(sum - A[r]), String(sum - A[l])],
        r === 3 ? 2 : 0,
        `sum giữ tổng cả cửa sổ [${l}, ${r - 1}] là ${sum - A[r]}, cộng thêm a[${r}] = ${A[r]}; chưa co l ở dòng này.`,
      );
    }
    while (sum > S) {
      const removed = A[l];
      const oldL = l;
      sum -= removed;
      l++;
      snap(
        [L('sum -= a[l]'), L('l++')],
        `Bỏ a[${oldL}] = ${removed} khỏi cửa sổ: sum = ${sum}, l = ${l}. ` +
          (sum > S
            ? `Vẫn ${sum} > ${S} nên tiếp tục co. `
            : `Giờ ${sum} ≤ ${S} nên dừng co. `) +
          `Mọi số đều dương nên mọi đoạn bắt đầu từ ${oldL} và kết thúc ở r' ≥ ${r} ` +
          `đều có tổng > ${S}. Vì vậy l không bao giờ cần lùi lại.`,
        { [oldL]: 'highlight' },
      );
    }
    const len = r - l + 1;
    const oldBest = best;
    if (len > best) {
      const old = best;
      best = len;
      bestL = l;
      snap(
        [L('if (r - l + 1 > best)'), L('bestL = l;')],
        `Cửa sổ [${l}, ${r}] dài ${len}, lớn hơn best cũ là ${old}, nên cập nhật best = ${best}, ` +
          `bestL = ${bestL}.`,
        {},
        'swap',
      );
    } else {
      snap(
        L('if (r - l + 1 > best)'),
        `Cửa sổ [${l}, ${r}] dài ${len}, không dài hơn best = ${best} ` +
          `(đoạn [${bestL}, ${bestL + best - 1}]) nên giữ nguyên.`,
      );
    }
    // Câu hỏi ở r = 1, 5, 9: best sau khi so độ dài cửa sổ.
    if (r === 1 || r === 5 || r === 9) {
      attachPredict(
        steps,
        `Cửa sổ hiện là [${l}, ${r}], best đang là ${oldBest}. Sau bước này \`best\` bằng bao nhiêu?`,
        String(best),
        [String(r - l), String(len), String(oldBest), String(len + 1)],
        r === 1 ? 0 : r === 5 ? 1 : 2,
        len > oldBest
          ? `Độ dài là r - l + 1 = ${len} (nhớ +1), lớn hơn ${oldBest} nên best được cập nhật.`
          : `Độ dài r - l + 1 = ${len} không lớn hơn ${oldBest} nên điều kiện \`>\` sai, best giữ nguyên.`,
      );
    }
  }

  r = n - 1;
  const seg = A.slice(bestL, bestL + best);
  snap(
    L('return best;'),
    `Hết dãy. Đoạn dài nhất có tổng ≤ ${S} là [${bestL}, ${bestL + best - 1}] ` +
      `gồm ${seg.join(' + ')} = ${seg.reduce((x, y) => x + y, 0)}, độ dài ${best}. ` +
      `Mỗi con trỏ chỉ tiến tối đa ${n} lần nên tổng thời gian là O(n).`,
    Object.fromEntries(seg.map((_, k) => [bestL + k, 'selected' as CellState])),
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'two-pointers',
  title: 'Hai con trỏ và cửa sổ trượt',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  buildTrace,
};

export default viz;
