import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'dijkstra',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Dijkstra tìm đường đi ngắn nhất từ một đỉnh nguồn $s$ tới mọi đỉnh khác, với điều kiện mọi cạnh có trọng số không âm. Đồ thị có $n$ đỉnh và $m$ cạnh.',
        },
        {
          type: 'p',
          text: 'Thuật toán chọn đỉnh theo kiểu tham lam: trong các đỉnh chưa chốt, đỉnh $u$ có $\\mathit{dist}[u]$ nhỏ nhất chắc chắn đã có khoảng cách đúng. Mọi đường khác tới $u$ phải rời tập đỉnh đã chốt qua một đỉnh chưa chốt $v$ đầu tiên. Đỉnh liền trước $v$ trên đường ấy đã chốt và đã nới $v$, nên đoạn đường tới $v$ dài ít nhất $\\mathit{dist}[v]$. Mà $\\mathit{dist}[v] \\ge \\mathit{dist}[u]$ vì $u$ có $\\mathit{dist}$ nhỏ nhất. Trọng số không âm nên phần còn lại không làm đường ngắn đi, vậy đường đó không ngắn hơn $\\mathit{dist}[u]$. Ta chốt đỉnh đó rồi dùng nó để nới (relax) các đỉnh kề. Hàng đợi ưu tiên (priority queue) giúp lấy nhanh đỉnh có khoảng cách nhỏ nhất.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Khởi tạo $\\mathit{dist}[s] = 0$ và $\\mathit{dist}[v] = +\\infty$ với mọi đỉnh $v$ khác (trong code là `INF`). Đẩy cặp $(0, s)$ vào hàng đợi ưu tiên.',
            'Lấy ra cặp $(d, u)$ có $d$ nhỏ nhất. Nếu $d \\ne \\mathit{dist}[u]$ thì cặp này đã cũ, bỏ qua. Mỗi cặp được đẩy vào lúc $\\mathit{dist}[u] = d$, sau đó $\\mathit{dist}[u]$ chỉ giảm, nên cặp cũ luôn có $d > \\mathit{dist}[u]$.',
            'Với mỗi cạnh $u \\to v$ trọng số $w$: nếu $\\mathit{dist}[u] + w < \\mathit{dist}[v]$ thì giảm $\\mathit{dist}[v]$ xuống $\\mathit{dist}[u] + w$ và đẩy cặp $(\\mathit{dist}[v], v)$ vào hàng đợi.',
            'Lặp tới khi hàng đợi rỗng.',
          ],
        },
        {
          type: 'p',
          text: 'Mỗi lần đẩy vào hay lấy ra khỏi hàng đợi ưu tiên tốn $O(\\log n)$, cộng lại thành $O((n + m) \\log n)$ cho cả thuật toán. Với $n = 10^5$, $\\log n$ (logarit cơ số 2) chỉ khoảng 17.',
        },
        {
          type: 'table',
          headers: ['Thuật toán', 'Trọng số âm', 'Phạm vi', 'Độ phức tạp'],
          rows: [
            ['Dijkstra', 'Không', 'Một nguồn', '$O((n + m) \\log n)$'],
            ['Bellman-Ford', 'Có, phát hiện được chu trình âm', 'Một nguồn', '$O(n m)$'],
            ['Floyd-Warshall', 'Có, nếu không có chu trình âm', 'Mọi cặp', '$O(n^3)$'],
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
          text: 'Tổng trọng số dễ vượt $2^{31}$, nên dùng `long long` cho `dist` và đặt `INF` khoảng `1e18`. Có cạnh âm thì một đỉnh đã lấy ra vẫn có thể bị giảm `dist`, và code mẫu sẽ đẩy lại đỉnh ấy. Nếu không có chu trình âm, kết quả vẫn đúng nhưng số lần lấy ra có thể tăng theo hàm mũ; có chu trình âm tới được từ nguồn thì vòng lặp không dừng. Đỉnh không tới được vẫn giữ `INF` và phải in theo yêu cầu của đề, thường là `-1`.',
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
        'Độ phức tạp $O((n + m) \\log n)$. Nhớ dùng `long long` cho khoảng cách và bỏ qua bản ghi cũ trong hàng đợi.',
    },
  ],
};

export default content;
