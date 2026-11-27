import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'dfs',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Tìm kiếm theo chiều sâu (Depth-First Search, DFS) cứ đi tiếp sang một đỉnh kề chưa thăm. Khi hết đường thì **quay lui (backtrack)** về đỉnh trước đó và thử ngả khác. Đi trong mê cung cũng làm như vậy.',
        },
        {
          type: 'p',
          text: 'DFS thường viết bằng đệ quy, hàm chỉ vài dòng. Nhiều thuật toán dựa trên DFS: đếm thành phần liên thông, tìm chu trình, sắp xếp tô-pô, tìm cầu và khớp, tìm thành phần liên thông mạnh. Ghi lại thời điểm vào $\\mathit{tin}[u]$ và thời điểm ra $\\mathit{tout}[u]$ của mỗi đỉnh $u$ giúp trả lời nhiều câu hỏi về cấu trúc đồ thị.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Hàm `dfs(u)` gán `vis[u] = true` và ghi thời điểm vào `tin[u]`.',
            'Duyệt từng đỉnh kề $v$ của $u$. Nếu $v$ chưa thăm thì gọi `dfs(v)`.',
            'Khi đã duyệt hết các đỉnh kề, ghi thời điểm ra `tout[u]` rồi trở về.',
            'Trong hàm `main`, gọi `dfs` cho mọi đỉnh chưa thăm để phủ cả đồ thị không liên thông. Độ phức tạp là $O(n + m)$, với $n$ là số đỉnh, $m$ là số cạnh.',
          ],
        },
        {
          type: 'p',
          text: 'Chạy tay trên đồ thị có ba cạnh $(1, 2)$, $(1, 3)$, $(2, 4)$, bắt đầu từ đỉnh 1. Thứ tự thăm là 1, 2, 4, 3.',
        },
        {
          type: 'table',
          headers: ['Bước', 'Đỉnh đang xét', 'Hành động', 'Ngăn xếp gọi hàm'],
          rows: [
            ['1', '1', 'Thăm 1, đi tới 2', '1'],
            ['2', '2', 'Thăm 2, đi tới 4', '1, 2'],
            ['3', '4', 'Thăm 4, hết đỉnh kề, quay lui', '1, 2, 4'],
            ['4', '2', 'Hết đỉnh kề, quay lui', '1, 2'],
            ['5', '1', 'Đi tới 3', '1, 3'],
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
          text: 'Dùng một biến đếm toàn cục, trong code mẫu là `timer_`, để ghi $\\mathit{tin}$ và $\\mathit{tout}$. Đỉnh $u$ là tổ tiên của $v$ trong cây DFS khi và chỉ khi $\\mathit{tin}[u] \\le \\mathit{tin}[v]$ và $\\mathit{tout}[v] \\le \\mathit{tout}[u]$.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Đệ quy sâu từ $10^5$ đến $10^6$ tầng có thể tràn ngăn xếp (stack overflow), nhất là khi các đỉnh nối thành một đường dài. Khi đó chuyển sang DFS dùng `stack` tự quản lý, hoặc kiểm tra giới hạn stack của trình chấm.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'DFS đệ quy, đếm thành phần liên thông và ghi tin/tout',
      source: `// Input: n m, tiếp theo m dòng "u v" (cạnh vô hướng, đỉnh từ 1)
// Output: số thành phần liên thông, rồi tin/tout của từng đỉnh
#include <bits/stdc++.h>
using namespace std;

const int N = 200005;
int n, m, timer_ = 0;
vector<int> adj[N];
bool vis[N];
int tin[N], tout[N];

void dfs(int u) {
    vis[u] = true;
    tin[u] = ++timer_;            // thời điểm vào đỉnh u
    for (int v : adj[u])
        if (!vis[v]) dfs(v);
    tout[u] = ++timer_;           // thời điểm rời đỉnh u
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> m;
    for (int i = 0; i < m; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    int comps = 0;
    for (int u = 1; u <= n; u++)
        if (!vis[u]) { comps++; dfs(u); } // đồ thị có thể không liên thông
    cout << comps << "\\n";
    for (int u = 1; u <= n; u++)
        cout << u << ": " << tin[u] << " " << tout[u] << "\\n";
    return 0;
}
`,
      explain:
        'Mỗi đỉnh được thăm một lần, mỗi cạnh được xét hai lần (một lần từ mỗi đầu), nên độ phức tạp là $O(n + m)$. Độ sâu đệ quy có thể lên tới $n$.',
    },
  ],
};

export default content;
