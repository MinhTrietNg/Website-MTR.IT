import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'dijkstra',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Dijkstra tìm đường đi ngắn nhất từ một đỉnh `s` tới mọi đỉnh trên đồ thị có trọng số **không âm**.',
        },
        {
          type: 'p',
          text: 'Ý tưởng tham lam: trong các đỉnh chưa chốt, đỉnh có `dist` nhỏ nhất chắc chắn đã đúng, vì mọi đường khác đều phải đi vòng qua đỉnh xa hơn. Ta chốt đỉnh đó rồi dùng nó để cải thiện (relax) các đỉnh kề. Hàng đợi ưu tiên (priority queue) giúp lấy đỉnh nhỏ nhất nhanh.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Gán `dist[v] = INF` cho mọi đỉnh, `dist[s] = 0`, đẩy `{0, s}` vào priority queue.',
            'Lấy cặp `{d, u}` nhỏ nhất ra. Nếu `d > dist[u]` thì đây là bản cũ, bỏ qua.',
            'Với mỗi cạnh `(u, v, w)`: nếu `dist[u] + w < dist[v]` thì cập nhật `dist[v]` và đẩy `{dist[v], v}` vào queue.',
            'Lặp đến khi queue rỗng. Độ phức tạp `O((V + E) log V)`.',
          ],
        },
        {
          type: 'table',
          headers: ['Thuật toán', 'Trọng số âm', 'Phạm vi', 'Độ phức tạp'],
          rows: [
            ['Dijkstra', 'Không', 'Một nguồn', '`O((V + E) log V)`'],
            ['Bellman-Ford', 'Có, phát hiện chu trình âm', 'Một nguồn', '`O(V * E)`'],
            ['Floyd-Warshall', 'Có (không chu trình âm)', 'Mọi cặp', '`O(V^3)`'],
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
          text: 'Dùng `priority_queue<pair<long long,int>, vector<...>, greater<...>>` để có min-heap. Dòng `if (d != dist[u]) continue;` là bắt buộc để không xử lý lại bản ghi cũ.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Tổng trọng số dễ vượt `2^31`: dùng `long long` cho `dist` và đặt `INF` khoảng `1e18`. Dijkstra **sai** khi có cạnh âm. Đỉnh không tới được vẫn giữ `INF`, cần in theo yêu cầu đề (thường là `-1`).',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Dijkstra với priority queue',
      source: `// Input: n m s, tiếp theo m dòng "u v w" (cạnh có hướng, w >= 0, đỉnh từ 1)
// Output: dist[1..n], -1 nếu không tới được
#include <bits/stdc++.h>
using namespace std;

typedef long long ll;
const int N = 200005;
const ll INF = 1e18;
int n, m, s;
vector<pair<int, int>> adj[N];
ll dist[N];

void dijkstra(int s) {
    fill(dist, dist + n + 1, INF);
    priority_queue<pair<ll, int>, vector<pair<ll, int>>, greater<pair<ll, int>>> pq;
    dist[s] = 0;
    pq.push({0, s});
    while (!pq.empty()) {
        auto [d, u] = pq.top(); pq.pop();
        if (d != dist[u]) continue;        // bản ghi cũ, bỏ qua
        for (auto [v, w] : adj[u]) {
            if (dist[u] + w < dist[v]) {   // relax cạnh (u, v)
                dist[v] = dist[u] + w;
                pq.push({dist[v], v});
            }
        }
    }
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> m >> s;
    for (int i = 0; i < m; i++) {
        int u, v, w;
        cin >> u >> v >> w;
        adj[u].push_back({v, w});
    }
    dijkstra(s);
    for (int v = 1; v <= n; v++)
        cout << (dist[v] == INF ? -1 : dist[v]) << " \\n"[v == n];
    return 0;
}
`,
      explain:
        'Độ phức tạp `O((V + E) log V)`. Nhớ dùng `long long` cho khoảng cách và bỏ qua bản ghi cũ trong queue.',
    },
  ],
};

export default content;
