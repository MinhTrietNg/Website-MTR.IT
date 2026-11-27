import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'dsu',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Cấu trúc các tập rời nhau** (Disjoint Set Union, DSU) quản lý các nhóm phần tử. Nó hỗ trợ hai thao tác:',
        },
        {
          type: 'list',
          items: [
            'Gộp hai nhóm làm một, trong code là hàm `unite`.',
            'Hỏi hai phần tử có cùng nhóm không, bằng cách so sánh kết quả của hàm `find`.',
          ],
        },
        {
          type: 'p',
          text: 'Mỗi nhóm được lưu thành một cây, gốc cây là đại diện của nhóm. Mảng $\\mathit{par}$ lưu cha của từng phần tử: $\\mathit{par}[x]$ là cha của $x$, còn gốc có $\\mathit{par}[x] = x$. Hai phần tử cùng nhóm khi và chỉ khi chúng có cùng gốc.',
        },
        {
          type: 'p',
          text: 'Hai kỹ thuật giúp mỗi thao tác chạy gần như $O(1)$:',
        },
        {
          type: 'list',
          items: [
            '**Nén đường đi (path compression)**: sau khi tìm gốc, cho mọi đỉnh trên đường đi trỏ thẳng về gốc.',
            '**Gộp theo kích thước (union by size)**: khi gộp, gắn gốc của cây nhỏ vào gốc của cây lớn.',
          ],
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Khởi tạo $\\mathit{par}[x] = x$ và $\\mathit{sz}[x] = 1$ với mọi $x$.',
            'Hàm `find(x)`: nếu $\\mathit{par}[x] = x$ thì $x$ là gốc, trả về $x$. Ngược lại gán `par[x] = find(par[x])` rồi trả về $\\mathit{par}[x]$.',
            'Hàm `unite(a, b)`: gán `a = find(a)` và `b = find(b)` để thay hai phần tử bằng gốc của chúng. Nếu hai gốc trùng nhau thì hai phần tử đã cùng nhóm, trả về `false`.',
            'Nếu hai gốc khác nhau, đổi chỗ để $\\mathit{sz}[a] \\ge \\mathit{sz}[b]$, rồi gán `par[b] = a` và `sz[a] += sz[b]`.',
          ],
        },
        {
          type: 'table',
          headers: ['Thao tác', '$\\mathit{par}[1..5]$ sau thao tác', 'Ghi chú'],
          rows: [
            ['Ban đầu', '1 2 3 4 5', 'Mỗi phần tử một nhóm'],
            ['`unite(1, 2)`', '1 1 3 4 5', 'Gắn 2 vào 1'],
            ['`unite(3, 4)`', '1 1 3 3 5', 'Gắn 4 vào 3'],
            ['`unite(2, 4)`', '1 1 1 3 5', 'Gốc 3 gắn vào gốc 1'],
            ['`find(4)`', '1 1 1 1 5', 'Nén đường đi: 4 trỏ thẳng về 1'],
          ],
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo cài đặt',
          text: 'Cho `unite` trả về `bool`, bằng `true` khi thật sự gộp hai nhóm khác nhau. Giá trị này dùng ngay được trong Kruskal và khi đếm số thành phần, vì mỗi lần gộp thành công thì số nhóm giảm 1.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên khởi tạo `par[x] = x`, hoặc gán `par[a] = b` khi chưa gọi `find`, sẽ làm hỏng cây. DSU không tách được nhóm đã gộp. Bài có thao tác xóa cạnh thường phải xử lý các thao tác theo thứ tự ngược thời gian, để việc xóa cạnh trở thành thêm cạnh.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'DSU với nén đường và gộp theo kích thước',
      source: `// Input: n q, tiếp theo q dòng "t u v": t = 1 gộp u, v; t = 2 hỏi u, v cùng nhóm?
// Output: với mỗi truy vấn t = 2 in YES hoặc NO
#include <bits/stdc++.h>
using namespace std;

const int N = 200005;
int par[N], sz[N];

int find(int x) {
    if (par[x] == x) return x;
    return par[x] = find(par[x]);   // nén đường đi
}

bool unite(int a, int b) {
    a = find(a); b = find(b);
    if (a == b) return false;
    if (sz[a] < sz[b]) swap(a, b);  // gắn cây nhỏ vào cây lớn
    par[b] = a;
    sz[a] += sz[b];
    return true;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    for (int i = 1; i <= n; i++) par[i] = i, sz[i] = 1;
    while (q--) {
        int t, u, v;
        cin >> t >> u >> v;
        if (t == 1) unite(u, v);
        else cout << (find(u) == find(v) ? "YES" : "NO") << "\\n";
    }
    return 0;
}
`,
      explain:
        'Mỗi thao tác chạy trong $O(\\alpha(n))$. Hàm $\\alpha$ tăng chậm đến mức coi như hằng số. Đừng quên khởi tạo `par[i] = i`.',
    },
  ],
};

export default content;
