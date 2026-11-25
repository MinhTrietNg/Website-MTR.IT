import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'dsu',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Cấu trúc các tập rời nhau (Disjoint Set Union, DSU) quản lý các nhóm phần tử, hỗ trợ hai thao tác: **gộp** hai nhóm (`unite`) và **hỏi** hai phần tử có cùng nhóm không (`find`).',
        },
        {
          type: 'p',
          text: 'Mỗi nhóm là một cây, gốc cây là "đại diện". `par[x]` trỏ tới cha của `x`. Hai phần tử cùng nhóm khi có cùng gốc. Hai kỹ thuật làm DSU gần như `O(1)`: **nén đường đi (path compression)** cho mọi đỉnh trên đường trỏ thẳng về gốc, và **gộp theo kích thước (union by size)** gắn cây nhỏ vào cây lớn.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Khởi tạo: `par[x] = x`, `sz[x] = 1` với mọi `x`.',
            '`find(x)`: nếu `par[x] == x` trả về `x`; ngược lại gán `par[x] = find(par[x])` rồi trả về.',
            '`unite(a, b)`: tìm gốc `a = find(a)`, `b = find(b)`. Nếu trùng thì đã cùng nhóm.',
            'Nếu khác: đảm bảo `sz[a] >= sz[b]`, gán `par[b] = a`, `sz[a] += sz[b]`.',
          ],
        },
        {
          type: 'table',
          headers: ['Thao tác', '`par[1..5]` sau thao tác', 'Ghi chú'],
          rows: [
            ['Ban đầu', '1 2 3 4 5', 'Mỗi phần tử một nhóm'],
            ['unite(1, 2)', '1 1 3 4 5', 'Gắn 2 vào 1'],
            ['unite(3, 4)', '1 1 3 3 5', 'Gắn 4 vào 3'],
            ['unite(2, 4)', '1 1 1 3 5', 'Gốc 3 gắn vào gốc 1'],
            ['find(4)', '1 1 1 1 5', 'Nén đường: 4 trỏ thẳng về 1'],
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
          text: 'Cho `unite` trả về `bool` (true nếu thật sự gộp). Rất tiện cho Kruskal và đếm số thành phần: mỗi lần gộp thành công thì số nhóm giảm 1.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên khởi tạo `par[x] = x` hoặc gán `par[a] = b` mà không gọi `find` trước sẽ làm hỏng cây. DSU **không hỗ trợ tách nhóm**; bài cần xóa cạnh thường phải xử lý ngược thời gian.',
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
        'Mỗi thao tác chạy trong `O(α(n))`, gần như hằng số. Đừng quên khởi tạo `par[i] = i`.',
    },
  ],
};

export default content;
