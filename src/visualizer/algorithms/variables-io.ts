import type { AlgorithmVisualization, BoardView, CellState, TraceStep } from '../types';
import { EMPTY_GRAPH } from '../types';

const code = `#include <bits/stdc++.h>
using namespace std;

int main() {
    int tuoi;
    double diem;
    char lop;
    cin >> tuoi >> diem >> lop;   // gõ: 13 8.75 A
    tuoi = tuoi + 1;
    int a = 2000000000;
    int tongInt = a + a;          // tràn số!
    long long x = 2000000000;
    long long tongLL = x + x;
    cout << tuoi << " " << diem << " " << lop << "\\n";
    cout << tongInt << "\\n";
    cout << tongLL << "\\n";
    return 0;
}`;

/** Một ô nhớ: tên biến, kiểu, số byte và giá trị hiện tại. */
interface Slot {
  name: string;
  type: string;
  bytes: number;
  value: string;
}

const ALL = ['tuoi', 'diem', 'lop', 'a', 'tongInt', 'x', 'tongLL'];

function buildTrace(): TraceStep[] {
  const lines = code.split('\n');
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
  setVal('tuoi', '13');
  snap(
    cinLine,
    'Người dùng gõ 13 8.75 A. Lệnh cin đọc từ trái sang phải: số đầu tiên 13 vào tuoi.',
    { written: ['tuoi'] },
  );
  setVal('diem', '8.75');
  snap(
    cinLine,
    'cin bỏ qua dấu cách rồi đọc tiếp 8.75 vào diem. Vì diem là double nên giữ được cả phần .75.',
    { written: ['diem'] },
  );
  setVal('lop', 'A');
  snap(
    cinLine,
    'Cuối cùng cin đọc ký tự A vào lop. Cả ba ô đã có giá trị thật, không còn số rác.',
    { written: ['lop'] },
  );

  snap(
    L('tuoi = tuoi + 1;'),
    'Lệnh gán chạy vế phải trước: đọc tuoi đang là 13, cộng 1 được 14.',
    { read: ['tuoi'] },
  );
  setVal('tuoi', '14');
  snap(
    L('tuoi = tuoi + 1;'),
    'Rồi mới ghi 14 vào ô tuoi, giá trị cũ 13 bị ghi đè. Dấu = là gán, không phải "bằng nhau".',
    { written: ['tuoi'] },
  );

  declare('a', 'int', 4, '2000000000');
  snap(
    L('int a = 2000000000'),
    'Tạo ô int a chứa 2000000000 (2 tỉ). Vẫn hợp lệ vì int chứa được tới 2147483647, ' +
      'khoảng 2,1 tỉ.',
    { written: ['a'] },
  );
  snap(
    L('int tongInt = a + a;'),
    'Tính a + a: đúng ra là 4000000000 (4 tỉ). Nhưng a là int nên phép cộng ' +
      'cũng làm bằng int, mà 4 tỉ > 2147483647.',
    { read: ['a'] },
  );
  declare('tongInt', 'int', 4, '-294967296');
  snap(
    L('int tongInt = a + a;'),
    'Kết quả không vừa 4 byte nên bị tràn số: tongInt nhận -294967296, một số âm sai hẳn. ' +
      'Máy không hề báo lỗi, đó là chỗ nguy hiểm.',
    { bad: ['tongInt'] },
  );

  declare('x', 'long long', 8, '2000000000');
  snap(
    L('long long x = 2000000000'),
    'Làm lại với long long: ô x cũng chứa 2 tỉ nhưng rộng 8 byte, chứa được tới ' +
      'khoảng 9,2 × 10¹⁸.',
    { written: ['x'] },
  );
  declare('tongLL', 'long long', 8, '4000000000');
  snap(
    L('long long tongLL = x + x;'),
    'x + x = 2000000000 + 2000000000 = 4000000000. Phép cộng làm bằng long long nên ' +
      'vừa ô, tongLL nhận đúng 4 tỉ.',
    { read: ['x'], written: ['tongLL'] },
  );

  screen.push('14 8.75 A');
  snap(
    L('cout << tuoi'),
    'cout in lần lượt tuoi, dấu cách, diem, dấu cách, lop rồi xuống dòng: màn hình hiện 14 8.75 A.',
    { read: ['tuoi', 'diem', 'lop'] },
  );
  screen.push('-294967296');
  snap(
    L('cout << tongInt'),
    'In tongInt: ra -294967296. Cộng hai số dương mà ra số âm là dấu hiệu chắc chắn của tràn số.',
    { bad: ['tongInt'] },
  );
  screen.push('4000000000');
  snap(
    L('cout << tongLL'),
    'In tongLL: ra 4000000000, đúng. Bài học: tổng hay tích có thể vượt 2 tỉ thì dùng long long.',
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
  buildTrace,
};

export default viz;
