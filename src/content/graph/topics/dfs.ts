import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'dfs',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Tìm kiếm theo chiều sâu (Depth-First Search, DFS) giống cách đi mê cung: cứ đi tiếp sang một đỉnh chưa thăm; khi bị kẹt thì **quay lui (backtrack)** về đỉnh trước đó và thử ngả khác.',
        },
        {
          type: 'p',
          text: 'DFS thường viết bằng đệ quy, rất ngắn. Nó là nền tảng cho nhiều thuật toán: đếm thành phần liên thông, tìm chu trình, sắp xếp topo, tìm cầu và khớp, thành phần liên thông mạnh. Ghi lại thời điểm vào `tin[u]` và ra `tout[u]` của mỗi đỉnh giúp trả lời nhiều câu hỏi về cấu trúc đồ thị.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Gọi `dfs(u)`: đánh dấu `vis[u] = true`, ghi `tin[u]`.',
            'Duyệt từng đỉnh kề `v` của `u`; nếu `v` chưa thăm thì gọi `dfs(v)`.',
            'Khi duyệt xong mọi đỉnh kề, ghi `tout[u]` và trở về.',
            'Ở hàm `main`, gọi `dfs` cho mọi đỉnh chưa thăm để phủ cả đồ thị không liên thông. Độ phức tạp `O(V + E)`.',
          ],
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
        {
          type: 'p',
          text: 'Bảng trên chạy tay trên đồ thị có cạnh 1-2, 1-3, 2-4: thứ tự thăm là 1, 2, 4, 3.',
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
          text: 'Dùng biến toàn cục `timer` để gán `tin`/`tout`. Đỉnh `u` là tổ tiên của `v` khi và chỉ khi `tin[u] <= tin[v]` và `tout[v] <= tout[u]`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Đệ quy sâu tới `10^5`–`10^6` tầng có thể tràn ngăn xếp (stack overflow), nhất là khi đồ thị là một đường thẳng. Khi đó chuyển sang DFS bằng `stack` tự quản lý hoặc kiểm tra giới hạn stack của trình chấm.',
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
        'Mỗi đỉnh và mỗi cạnh được xét hằng số lần nên độ phức tạp `O(V + E)`. Chú ý độ sâu đệ quy có thể bằng `n`.',
    },
  ],
};

export default content;
