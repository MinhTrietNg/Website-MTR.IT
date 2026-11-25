import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'dag-dp',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Trên đồ thị có hướng không chu trình (Directed Acyclic Graph, DAG), nhiều bài toán khó trên đồ thị thường trở nên dễ: đường đi dài nhất, đếm số đường đi, đường ngắn nhất có cạnh âm.',
        },
        {
          type: 'p',
          text: 'Lý do: DAG có thứ tự topo. Duyệt đỉnh theo thứ tự này thì khi xử lý `u`, mọi đỉnh đi tới được `u` đã có kết quả cuối cùng. Ta chỉ cần "đẩy" kết quả từ `u` sang các đỉnh kề: `dp[v] = max(dp[v], dp[u] + w)` cho đường dài nhất, hoặc `cnt[v] += cnt[u]` để đếm đường đi.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Tìm thứ tự topo bằng Kahn hoặc DFS.',
            'Khởi tạo: `cnt[s] = 1`, `dp[s] = 0`; các đỉnh khác `dp = -INF` (chưa tới được), `cnt = 0`.',
            'Duyệt `u` theo thứ tự topo; nếu `u` tới được thì với mỗi cạnh `u -> v`: cập nhật `dp[v]` và `cnt[v]`.',
            'Đọc đáp án tại đích `t`. Độ phức tạp `O(V + E)`.',
          ],
        },
        {
          type: 'table',
          headers: ['Bài toán', 'Công thức chuyển'],
          rows: [
            ['Đường đi dài nhất', '`dp[v] = max(dp[v], dp[u] + w)`'],
            ['Đường đi ngắn nhất', '`dp[v] = min(dp[v], dp[u] + w)` (cạnh âm vẫn đúng)'],
            ['Đếm số đường đi', '`cnt[v] = (cnt[v] + cnt[u]) % MOD`'],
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
          text: 'Nếu đồ thị có chu trình, nén thành phần liên thông mạnh (SCC) để được DAG rồi mới làm DP. Có thể viết DP bằng DFS có nhớ (memoization) thay cho thứ tự topo.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Số đường đi tăng theo hàm mũ: luôn lấy modulo theo đề. Đường dài nhất trên đồ thị **có chu trình** là bài NP-khó; chỉ làm cách này khi chắc chắn là DAG. Đỉnh không tới được từ `s` không được dùng để cập nhật.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đường dài nhất và số đường đi từ 1 tới n trên DAG',
      source: `// Input: n m, tiếp theo m dòng "u v w" (cạnh có hướng, đồ thị là DAG, đỉnh từ 1)
// Output: độ dài đường dài nhất từ 1 tới n và số đường đi (mod 1e9+7), hoặc -1
#include <bits/stdc++.h>
using namespace std;

typedef long long ll;
const int N = 200005;
const ll MOD = 1e9 + 7, NEG = LLONG_MIN;
int n, m, deg[N];
vector<pair<int, int>> adj[N];
ll dp[N], cnt[N];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> m;
    for (int i = 0; i < m; i++) {
        int u, v, w;
        cin >> u >> v >> w;
        adj[u].push_back({v, w});
        deg[v]++;
    }
    queue<int> q;                         // Kahn: lấy thứ tự topo
    for (int v = 1; v <= n; v++) if (deg[v] == 0) q.push(v);
    fill(dp, dp + n + 1, NEG);
    dp[1] = 0; cnt[1] = 1;
    while (!q.empty()) {
        int u = q.front(); q.pop();
        for (auto [v, w] : adj[u]) {
            if (dp[u] != NEG) {           // chỉ đẩy từ đỉnh tới được
                dp[v] = max(dp[v], dp[u] + w);
                cnt[v] = (cnt[v] + cnt[u]) % MOD;
            }
            if (--deg[v] == 0) q.push(v);
        }
    }
    if (dp[n] == NEG) cout << -1 << "\\n";
    else cout << dp[n] << " " << cnt[n] << "\\n";
    return 0;
}
`,
      explain:
        'Thứ tự topo cùng DP đều `O(V + E)`. Bỏ qua đỉnh chưa tới được để không cộng nhầm từ `-INF`.',
    },
  ],
};

export default content;
