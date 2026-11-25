import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'graph-representation',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Đồ thị (graph) gồm tập đỉnh (vertex) và tập cạnh (edge). Trước khi chạy thuật toán, cần lưu đồ thị trong bộ nhớ sao cho truy cập nhanh. Cách lưu ảnh hưởng trực tiếp tới tốc độ và bộ nhớ.',
        },
        {
          type: 'p',
          text: 'Ba cách phổ biến: **ma trận kề (adjacency matrix)** `a[u][v]`, **danh sách kề (adjacency list)** `adj[u]` chứa các đỉnh kề của `u`, và **danh sách cạnh (edge list)** lưu từng bộ `(u, v, w)`. Trong thi HSG, danh sách kề là lựa chọn mặc định.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'table',
          headers: ['Tiêu chí', 'Ma trận kề', 'Danh sách kề', 'Danh sách cạnh'],
          rows: [
            ['Bộ nhớ', '`O(V^2)`', '`O(V + E)`', '`O(E)`'],
            ['Kiểm tra cạnh (u, v)', '`O(1)`', '`O(deg(u))`', '`O(E)`'],
            ['Duyệt đỉnh kề của u', '`O(V)`', '`O(deg(u))`', '`O(E)`'],
            ['Dùng khi', '`n <= 1000`, Floyd', 'Hầu hết bài: BFS, DFS, Dijkstra', 'Kruskal, Bellman-Ford'],
          ],
        },
        {
          type: 'steps',
          items: [
            'Đọc `n`, `m`.',
            'Với mỗi cạnh `u v` (có thể kèm `w`): thêm `v` vào `adj[u]`.',
            'Nếu đồ thị vô hướng, thêm cả `u` vào `adj[v]`.',
            'Đồ thị có trọng số thì lưu cặp `{v, w}` trong `adj[u]`.',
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
          text: 'Khai báo `vector<pair<int,int>> adj[N]` toàn cục. Với nhiều test trong một file, nhớ `adj[i].clear()` cho `i` từ 1 tới `n` trước mỗi test.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Ma trận `int a[100000][100000]` cần khoảng 40 GB, chắc chắn quá bộ nhớ. Đề có thể cho cạnh lặp (multi-edge) hoặc khuyên (self-loop); đọc kỹ đề và đánh số đỉnh từ 1 cho khớp input.',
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
        'Đọc đồ thị mất `O(V + E)` với danh sách kề, nhưng ma trận kề luôn tốn `O(V^2)` bộ nhớ. Chọn đúng cách lưu theo giới hạn `n`.',
    },
  ],
};

export default content;
