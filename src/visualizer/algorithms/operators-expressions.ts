import type { AlgorithmVisualization, BoardView, CellState, TraceStep } from '../types';
import { EMPTY_GRAPH } from '../types';

const code = `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;                // gõ: 472
    int tram = n / 100;
    int chuc = n / 10 % 10;
    int dv = n % 10;
    int t = 2 + 3 * 4;
    int u = (2 + 3) * 4;
    int a = 10;
    a += 5;
    a -= 3;
    a *= 2;
    a /= 5;
    a %= 3;
    a++;
    cout << tram << chuc << dv << " " << t << " " << u << " " << a << "\\n";
    return 0;
}`;

const NAMES = ['n', 'tram', 'chuc', 'dv', 't', 'u', 'a'];

function buildTrace(): TraceStep[] {
  const lines = code.split('\n');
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
  const n = 472;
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

  let a = 10;
  val.a = String(a);
  snap(L('int a = 10;'), 'Tạo biến a = 10 để thử các phép gán gộp.', 'a = 10', {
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
  buildTrace,
};

export default viz;
