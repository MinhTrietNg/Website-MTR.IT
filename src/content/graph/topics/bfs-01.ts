import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'bfs-01',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'BFS 0-1 tìm đường đi ngắn nhất khi mỗi cạnh có trọng số 0 hoặc 1. Ví dụ đi trên lưới: đi thẳng không tốn lần đổi hướng nào, rẽ tốn 1 lần. Hoặc đi qua ô trống tốn 0, phá một bức tường tốn 1.',
        },
        {
          type: 'p',
          text: 'Ta thay hàng đợi thường bằng hàng đợi hai đầu (deque). Đi theo cạnh 0 thì khoảng cách không đổi, nên đẩy đỉnh mới vào đầu deque; đi theo cạnh 1 thì đẩy vào cuối. Nhờ vậy khoảng cách trong deque luôn không giảm từ đầu tới cuối. Deque làm đúng việc của hàng đợi ưu tiên trong Dijkstra, nhưng mỗi thao tác chỉ tốn $O(1)$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Khởi tạo $\\mathit{dist}[s] = 0$ và $\\mathit{dist}[v] = +\\infty$ với mọi đỉnh $v$ khác (trong code là `INF`). Đẩy $s$ vào deque.',
            'Lấy đỉnh $u$ ở đầu deque.',
            'Với mỗi cạnh $u \\to v$ trọng số $w$: nếu $\\mathit{dist}[u] + w < \\mathit{dist}[v]$ thì giảm $\\mathit{dist}[v]$ xuống $\\mathit{dist}[u] + w$. Cạnh có $w = 0$ thì đẩy $v$ vào đầu deque, cạnh có $w = 1$ thì đẩy vào cuối.',
            'Lặp tới khi deque rỗng. Độ phức tạp $O(n + m)$, với $n$ là số đỉnh và $m$ là số cạnh.',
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
          text: 'Không cần mảng `visited`, chỉ cần điều kiện $\\mathit{dist}[u] + w < \\mathit{dist}[v]$. Một đỉnh có thể vào deque nhiều lần, nhưng tổng số lần vẫn là $O(n + m)$.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Không được đánh dấu đỉnh đã thăm ngay khi đẩy vào deque như BFS thường, vì đỉnh đó còn có thể được cải thiện sau qua cạnh 0. Cách này chỉ dùng khi mọi trọng số là 0 hoặc 1; trọng số khác thì dùng Dijkstra.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'BFS 0-1 với deque',
      source: `// Input: n m s, tiếp theo m dòng "u v w" (cạnh có hướng, w là 0 hoặc 1, đỉnh từ 1)
// Output: dist[1..n], -1 nếu không tới được
#include <bits/stdc++.h>
using namespace std;

const int N = 200005, INF = 1e9;
int n, m, s;
vector<pair<int, int>> adj[N];
int dist[N];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> m >> s;
    for (int i = 0; i < m; i++) {
        int u, v, w;
        cin >> u >> v >> w;
        adj[u].push_back({v, w});
    }
    fill(dist, dist + n + 1, INF);
    deque<int> dq;
    dist[s] = 0;
    dq.push_back(s);
    while (!dq.empty()) {
        int u = dq.front(); dq.pop_front();
        for (auto [v, w] : adj[u]) {
            if (dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                if (w == 0) dq.push_front(v); // cạnh 0: ưu tiên xét trước
                else dq.push_back(v);         // cạnh 1: xét sau
            }
        }
    }
    for (int v = 1; v <= n; v++)
        cout << (dist[v] == INF ? -1 : dist[v]) << " \\n"[v == n];
    return 0;
}
`,
      explain:
        'Độ phức tạp $O(n + m)$, nhanh hơn Dijkstra khi trọng số chỉ là 0 hoặc 1. Cạnh 0 đẩy vào đầu deque, cạnh 1 đẩy vào cuối.',
    },
  ],
};

export default content;
