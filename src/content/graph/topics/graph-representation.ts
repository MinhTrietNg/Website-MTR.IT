import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'graph-representation',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Đồ thị (graph) gồm tập đỉnh (vertex) và tập cạnh (edge). Trong bài này, $n$ là số đỉnh và $m$ là số cạnh. Trước khi chạy thuật toán, cần lưu đồ thị trong bộ nhớ sao cho truy cập nhanh. Cách lưu quyết định cả tốc độ lẫn bộ nhớ.',
        },
        {
          type: 'p',
          text: 'Có ba cách lưu thường dùng:',
        },
        {
          type: 'list',
          items: [
            '**Ma trận kề (adjacency matrix)**: ô `a[u][v]` cho biết có cạnh $(u, v)$ hay không, hoặc trọng số của cạnh đó.',
            '**Danh sách kề (adjacency list)**: `adj[u]` chứa các đỉnh kề với $u$.',
            '**Danh sách cạnh (edge list)**: lưu từng bộ $(u, v, w)$, gồm hai đầu và trọng số của cạnh.',
          ],
        },
        {
          type: 'p',
          text: 'Trong thi học sinh giỏi, danh sách kề là lựa chọn mặc định.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'p',
          text: 'Bảng dưới so sánh ba cách lưu. Bậc của đỉnh $u$ là số đỉnh kề với $u$, ký hiệu $\\deg u$.',
        },
        {
          type: 'table',
          headers: ['Tiêu chí', 'Ma trận kề', 'Danh sách kề', 'Danh sách cạnh'],
          rows: [
            ['Bộ nhớ', '$O(n^2)$', '$O(n + m)$', '$O(m)$'],
            ['Kiểm tra cạnh $(u, v)$', '$O(1)$', '$O(\\deg u)$', '$O(m)$'],
            ['Duyệt đỉnh kề của $u$', '$O(n)$', '$O(\\deg u)$', '$O(m)$'],
            ['Dùng khi', '$n \\le 1000$, Floyd', 'Phần lớn các bài: BFS, DFS, Dijkstra', 'Kruskal, Bellman-Ford'],
          ],
        },
        {
          type: 'steps',
          items: [
            'Đọc số đỉnh $n$ và số cạnh $m$.',
            'Đọc từng cạnh gồm hai đầu $u$, $v$ (có thể kèm trọng số $w$), rồi thêm $v$ vào `adj[u]`.',
            'Nếu đồ thị vô hướng, thêm cả $u$ vào `adj[v]`.',
            'Nếu đồ thị có trọng số, lưu cặp `{v, w}` vào `adj[u]`.',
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
          text: 'Khai báo `vector<pair<int,int>> adj[N]` ở phạm vi toàn cục. Nếu một file có nhiều test, nhớ gọi `adj[i].clear()` với $i$ từ 1 đến $n$ trước mỗi test.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Ma trận `int a[100000][100000]` cần khoảng 40 GB, vượt xa giới hạn bộ nhớ. Đề có thể cho cạnh lặp (multi-edge) hoặc khuyên (self-loop), nên cần đọc kỹ đề. Đánh số đỉnh từ 1 cho khớp với input.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Ba cách lưu đồ thị có trọng số',
      source: `// Input: n m, tiếp theo m dòng "u v w" (cạnh vô hướng, đỉnh từ 1)
// Output: danh sách kề của từng đỉnh
#include <bits/stdc++.h>
using namespace std;

const int N = 1005;
int n, m;
long long a[N][N];                 // ma trận kề, chỉ dùng khi n nhỏ
vector<pair<int, int>> adj[N];     // danh sách kề: {đỉnh kề, trọng số}
struct Edge { int u, v, w; };
vector<Edge> edges;                // danh sách cạnh

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> m;
    for (int i = 0; i < m; i++) {
        int u, v, w;
        cin >> u >> v >> w;
        a[u][v] = a[v][u] = w;
        adj[u].push_back({v, w});
        adj[v].push_back({u, w});  // vô hướng: thêm cả hai chiều
        edges.push_back({u, v, w});
    }
    for (int u = 1; u <= n; u++) {
        cout << u << ":";
        for (auto [v, w] : adj[u]) cout << " (" << v << "," << w << ")";
        cout << "\\n";
    }
    return 0;
}
`,
      explain:
        'Với danh sách kề, đọc đồ thị mất $O(n + m)$. Ma trận kề luôn tốn $O(n^2)$ bộ nhớ dù đồ thị ít cạnh, nên chọn cách lưu theo giới hạn của $n$.',
    },
  ],
};

export default content;
