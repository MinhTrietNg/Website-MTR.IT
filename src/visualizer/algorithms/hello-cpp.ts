import type {
  AlgorithmVisualization,
  BoardView,
  CellState,
  StructureItem,
  TraceStep,
} from '../types';
import { EMPTY_GRAPH } from '../types';

const code = `#include <iostream>
using namespace std;

int main() {
    cout << "Xin chao!" << endl;
    cout << "Toi hoc C++." << "\\n";
    cout << "12 + 30 = " << 12 + 30 << "\\n";
    return 0;
}`;

/** Các phần của chương trình, theo thứ tự máy đọc từ trên xuống. */
const PARTS = ['#include', 'using', 'main', 'lệnh 1', 'lệnh 2', 'lệnh 3', 'return'];
/** Phần nào là một lệnh, phải kết thúc bằng dấu chấm phẩy. */
const NEEDS_SEMI = [false, true, false, true, true, true, true];

/** Một mẩu mà cout in ra: chữ trong nháy kép, phép tính, hoặc xuống dòng. */
type Piece =
  | { kind: 'text'; text: string }
  | { kind: 'sum'; a: number; b: number }
  | { kind: 'newline'; how: 'endl' | '\\n' };

const CURSOR = '▌';

function buildTrace(): TraceStep[] {
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const found = lines.flatMap((l, k) => (l.includes(needle) ? [k + 1] : []));
    if (found.length !== 1) throw new Error(needle);
    return found[0];
  };
  const steps: TraceStep[] = [];
  // Màn hình: các dòng đã xong và dòng đang viết dở (con trỏ nằm cuối dòng này).
  const done: string[] = [];
  let cur = '';
  let part = -1; // phần đang chạy; -1: chưa bắt đầu
  let finished = false;

  const snap = (line: number | number[], description: string, fresh = false): void => {
    const status = (k: number): { value: string; state: CellState } => {
      if (finished || k < part) return { value: 'xong', state: 'sorted' };
      if (k === part) return { value: 'đang', state: 'active' };
      return { value: 'chờ', state: 'default' };
    };
    const board: BoardView = {
      rows: [
        { label: 'trạng thái', cells: PARTS.map((_, k) => status(k)) },
        {
          label: 'cần ;',
          cells: NEEDS_SEMI.map((need, k) => ({
            value: need ? 'có' : '—',
            state: (k === part && !finished ? 'compare' : 'default') as CellState,
          })),
        },
      ],
      colLabels: PARTS,
      caption: finished
        ? `Chương trình đã chạy xong, in ${done.length} dòng`
        : `Màn hình có ${done.length} dòng đã xong`,
    };
    const items: StructureItem[] = done.map((t) => ({ label: t }));
    if (!finished) items.push({ label: cur + CURSOR });
    if (fresh && items.length > 0) {
      // Nhấn mạnh dòng vừa thay đổi (dòng đang viết, hoặc dòng vừa xong).
      const k = cur === '' && done.length > 0 ? done.length - 1 : items.length - 1;
      items[k] = { ...items[k], state: 'new' };
    }
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures: [{ kind: 'list', title: 'Màn hình', items }],
      variables: { 'dòng đã in': String(done.length) },
      board: JSON.parse(JSON.stringify(board)) as BoardView,
    });
  };

  /** cout in một mẩu; trả về câu giải thích ngắn. */
  const print = (p: Piece): string => {
    if (p.kind === 'text') {
      cur += p.text;
      return `Chữ trong nháy kép được in y nguyên: "${p.text}".`;
    }
    if (p.kind === 'sum') {
      const v = p.a + p.b;
      cur += String(v);
      return (
        `${p.a} + ${p.b} không có nháy kép nên máy tính trước: ${p.a} + ${p.b} = ${v}, ` +
        `rồi in ${v}.`
      );
    }
    done.push(cur);
    cur = '';
    return p.how === 'endl'
      ? 'endl đưa con trỏ xuống đầu dòng mới.'
      : '"\\n" cũng xuống dòng, giống endl nhưng chạy nhanh hơn.';
  };

  snap(
    L('#include <iostream>'),
    'Máy đọc chương trình từ trên xuống. #include <iostream> mượn thư viện ' +
      'nhập/xuất, nhờ đó mới dùng được cout. Dòng này không có dấu ; vì nó ' +
      'không phải lệnh, chỉ là lời dặn cho trình biên dịch.',
  );
  part = 1;
  snap(
    L('using namespace std;'),
    'using namespace std; cho phép viết gọn cout thay vì std::cout. ' +
      'Đây là một lệnh nên kết thúc bằng dấu ;, giống dấu chấm cuối câu.',
  );
  part = 2;
  snap(
    L('int main()'),
    'int main() là hàm chính: máy bắt đầu chạy từ đây. Mọi lệnh của main ' +
      'nằm giữa cặp ngoặc { và }. Màn hình lúc này còn trống, con trỏ ở đầu dòng.',
  );

  part = 3;
  const l1 = L('"Xin chao!"');
  snap(l1, print({ kind: 'text', text: 'Xin chao!' }) + ' Con trỏ đứng ngay sau dấu !.', true);
  snap(
    l1,
    print({ kind: 'newline', how: 'endl' }) +
      ' Dấu ; cuối dòng báo lệnh thứ nhất đã hết.',
    true,
  );

  part = 4;
  const l2 = L('"Toi hoc C++."');
  snap(l2, print({ kind: 'text', text: 'Toi hoc C++.' }), true);
  snap(l2, print({ kind: 'newline', how: '\\n' }), true);

  part = 5;
  const l3 = L('"12 + 30 = "');
  snap(
    l3,
    print({ kind: 'text', text: '12 + 30 = ' }) +
      ' Phần này nằm trong nháy kép nên máy không tính, chỉ chép lại.',
    true,
  );
  snap(l3, print({ kind: 'sum', a: 12, b: 30 }), true);
  snap(l3, print({ kind: 'newline', how: '\\n' }) + ' Lệnh thứ ba xong.', true);

  part = 6;
  snap(
    L('return 0;'),
    'return 0; báo cho máy biết chương trình kết thúc bình thường. ' +
      'Số 0 nghĩa là không có lỗi.',
  );
  finished = true;
  snap(
    L('}'),
    `Gặp dấu } đóng main, chương trình dừng. Màn hình có đúng ${done.length} dòng. ` +
      'Nếu quên một dấu ;, g++ sẽ báo lỗi "expected \';\'" và không chạy được.',
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'hello-cpp',
  title: 'Chương trình đầu tiên: in ra màn hình',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  buildTrace,
};

export default viz;
