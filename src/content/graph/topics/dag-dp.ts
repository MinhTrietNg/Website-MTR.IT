import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'dag-dp',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Nhiều bài khó trên đồ thị tổng quát trở nên dễ trên đồ thị có hướng không chu trình (Directed Acyclic Graph, DAG). Ba ví dụ: tìm đường đi dài nhất, đếm số đường đi, tìm đường đi ngắn nhất khi có cạnh âm.',
        },
        {
          type: 'p',
          text: 'Lý do là DAG có thứ tự tô-pô. Duyệt đỉnh theo thứ tự này thì khi xử lý $u$, mọi đỉnh đi tới được $u$ đã có kết quả cuối cùng. Gọi $\\mathit{dp}[v]$ là độ dài đường đi dài nhất từ $s$ tới $v$, $\\mathit{cnt}[v]$ là số đường đi từ $s$ tới $v$. Với mọi đỉnh $v \\ne s$:',
        },
        {
          type: 'math',
          tex: '\\begin{aligned} \\mathit{dp}[v] &= \\max_{u \\to v} \\bigl(\\mathit{dp}[u] + w(u, v)\\bigr) \\\\ \\mathit{cnt}[v] &= \\sum_{u \\to v} \\mathit{cnt}[u] \\end{aligned}',
          caption: 'Truy hồi trên DAG',
        },
        {
          type: 'p',
          text: 'Ở dòng đầu, $\\max$ lấy trên mọi cạnh $u \\to v$ đi vào $v$, với $w(u, v)$ là trọng số của cạnh. Dòng thứ hai là tổng của $\\mathit{cnt}[u]$ trên cùng các cạnh đó. Điều kiện đầu là $\\mathit{dp}[s] = 0$ và $\\mathit{cnt}[s] = 1$.',
        },
        {
          type: 'p',
          text: 'Khi cài đặt, ta không gom các cạnh đi vào $v$ mà đẩy kết quả từ $u$ sang từng đỉnh kề. Với mỗi cạnh $u \\to v$ trọng số $w$, chương trình chạy `dp[v] = max(dp[v], dp[u] + w)` và `cnt[v] += cnt[u]`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Tìm thứ tự tô-pô bằng thuật toán Kahn hoặc DFS.',
            'Khởi tạo $\\mathit{dp}[s] = 0$ và $\\mathit{cnt}[s] = 1$. Mọi đỉnh $v$ khác có $\\mathit{dp}[v] = -\\infty$, nghĩa là chưa tới được, và $\\mathit{cnt}[v] = 0$.',
            'Duyệt $u$ theo thứ tự tô-pô. Nếu $u$ tới được từ $s$ thì với mỗi cạnh $u \\to v$, cập nhật $\\mathit{dp}[v]$ và $\\mathit{cnt}[v]$ theo bảng dưới.',
            'Đọc đáp án tại đỉnh đích $t$.',
          ],
        },
        {
          type: 'p',
          text: 'Với $n$ đỉnh và $m$ cạnh, độ phức tạp là $O(n + m)$.',
        },
        {
          type: 'table',
          headers: ['Bài toán', 'Câu lệnh cập nhật'],
          rows: [
            ['Đường đi dài nhất', '`dp[v] = max(dp[v], dp[u] + w)`'],
            ['Đường đi ngắn nhất', '`dp[v] = min(dp[v], dp[u] + w)`, vẫn đúng khi có cạnh âm'],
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
          text: 'Nếu đồ thị có chu trình, nén mỗi thành phần liên thông mạnh (SCC) thành một đỉnh để được DAG, rồi mới làm quy hoạch động. Cũng có thể viết quy hoạch động bằng DFS có nhớ (memoization) thay cho thứ tự tô-pô.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Số đường đi tăng theo hàm mũ, nên luôn lấy modulo theo đề. Đường đi dài nhất trên đồ thị có chu trình là bài NP-khó, nên chỉ làm cách này khi đề bảo đảm đồ thị là DAG. Đỉnh không tới được từ $s$ không được dùng để cập nhật.',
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
        'Code lấy $s = 1$, $t = n$ và gộp thuật toán Kahn với quy hoạch động vào cùng một vòng lặp, tổng cộng $O(n + m)$. Đỉnh chưa tới được giữ giá trị `NEG`; điều kiện `dp[u] != NEG` bỏ qua các đỉnh này để không cộng nhầm từ $-\\infty$.',
    },
  ],
};

export default content;
