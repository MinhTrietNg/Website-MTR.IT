import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'bfs-01',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'BFS 0-1 tìm đường đi ngắn nhất khi mỗi cạnh chỉ có trọng số **0 hoặc 1**. Ví dụ: đi trên lưới, đi thẳng mất 0 lần đổi hướng, rẽ mất 1 lần; hoặc đi qua ô trống mất 0, phá tường mất 1.',
        },
        {
          type: 'p',
          text: 'Thay queue bằng hàng đợi hai đầu (deque). Đi theo cạnh 0 thì khoảng cách không đổi, nên đẩy đỉnh mới vào **đầu** deque; đi theo cạnh 1 thì đẩy vào **cuối**. Deque luôn giữ khoảng cách không giảm từ đầu tới cuối, giống priority queue của Dijkstra nhưng không mất `log`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Gán `dist[v] = INF`, `dist[s] = 0`, đẩy `s` vào deque.',
            'Lấy `u` ở đầu deque.',
            'Với cạnh `(u, v, w)`: nếu `dist[u] + w < dist[v]` thì cập nhật; `w == 0` đẩy `v` vào đầu, `w == 1` đẩy vào cuối.',
            'Lặp đến khi deque rỗng. Độ phức tạp `O(V + E)`.',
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
          text: 'Không cần mảng `visited`; điều kiện `dist[u] + w < dist[v]` đã đủ. Một đỉnh có thể vào deque nhiều lần nhưng tổng số lần vẫn là `O(V + E)`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Đánh dấu "đã thăm" ngay khi đẩy vào như BFS thường là **sai**, vì đỉnh có thể được cải thiện sau qua cạnh 0. Chỉ áp dụng khi trọng số đúng là 0 và 1; trọng số khác thì dùng Dijkstra.',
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
        'Độ phức tạp `O(V + E)`, nhanh hơn Dijkstra khi trọng số chỉ là 0/1. Cạnh 0 đẩy đầu, cạnh 1 đẩy cuối.',
    },
  ],
};

export default content;
