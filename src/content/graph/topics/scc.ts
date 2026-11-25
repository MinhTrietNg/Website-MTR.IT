import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'scc',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Trên đồ thị có hướng, một **thành phần liên thông mạnh (Strongly Connected Component, SCC)** là nhóm đỉnh lớn nhất mà hai đỉnh bất kỳ trong nhóm đều đi được tới nhau.',
        },
        {
          type: 'p',
          text: 'Gom mỗi SCC thành một đỉnh, ta được **đồ thị nén (condensation)** luôn là DAG, rất hợp để làm topo và quy hoạch động. Thuật toán Tarjan dùng một lần DFS với `num` và `low` giống bài cầu khớp, thêm một ngăn xếp (stack) chứa các đỉnh đang "mở". Khi `low[u] == num[u]`, `u` là gốc của một SCC: lấy các đỉnh khỏi stack cho tới `u`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'DFS từ `u`: gán `num[u] = low[u] = ++timer`, đẩy `u` vào stack.',
            'Với cạnh `u -> v`: nếu `v` chưa thăm thì `dfs(v)` rồi `low[u] = min(low[u], low[v])`.',
            'Nếu `v` đã thăm và **còn trong stack** (chưa thuộc SCC nào) thì `low[u] = min(low[u], num[v])`.',
            'Sau khi duyệt hết, nếu `low[u] == num[u]`: lấy đỉnh khỏi stack đến khi gặp `u`, gán cùng một mã SCC.',
            'Gọi DFS cho mọi đỉnh chưa thăm. Độ phức tạp `O(V + E)`.',
          ],
        },
        {
          type: 'table',
          headers: ['Thuật toán', 'Số lần DFS', 'Đặc điểm'],
          rows: [
            ['Tarjan', '1', 'Dùng `num`, `low` và stack; SCC ra theo thứ tự topo ngược'],
            ['Kosaraju', '2', 'DFS trên đồ thị gốc lấy thứ tự rời đỉnh, rồi DFS trên đồ thị đảo cạnh'],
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
          text: 'Sau khi có mã `comp[u]`, dựng đồ thị nén: với mỗi cạnh `u -> v` mà `comp[u] != comp[v]` thì thêm cạnh giữa hai SCC. Mã SCC của Tarjan đã là thứ tự topo ngược của đồ thị nén.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Chỉ cập nhật `low` qua đỉnh **còn trong stack**; quên điều kiện này sẽ gộp nhầm các SCC khác nhau. Đánh dấu `comp[v]` (hoặc `inStack[v] = false`) ngay khi lấy khỏi stack.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Tarjan tìm thành phần liên thông mạnh',
      source: `// Input: n m, tiếp theo m dòng "u v" (cạnh có hướng u -> v, đỉnh từ 1)
// Output: số SCC, rồi mã SCC của từng đỉnh
#include <bits/stdc++.h>
using namespace std;

const int N = 200005;
int n, m, timer_ = 0, sccCnt = 0;
vector<int> adj[N];
int num[N], low[N], comp[N];
bool inStack[N];
stack<int> st;

void dfs(int u) {
    num[u] = low[u] = ++timer_;
    st.push(u); inStack[u] = true;
    for (int v : adj[u]) {
        if (!num[v]) {
            dfs(v);
            low[u] = min(low[u], low[v]);
        } else if (inStack[v]) {
            low[u] = min(low[u], num[v]);   // chỉ xét đỉnh còn trong stack
        }
    }
    if (low[u] == num[u]) {                 // u là gốc của một SCC
        sccCnt++;
        while (true) {
            int v = st.top(); st.pop();
            inStack[v] = false;
            comp[v] = sccCnt;
            if (v == u) break;
        }
    }
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> m;
    for (int i = 0; i < m; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
    }
    for (int u = 1; u <= n; u++)
        if (!num[u]) dfs(u);
    cout << sccCnt << "\\n";
    for (int u = 1; u <= n; u++) cout << comp[u] << " \\n"[u == n];
    return 0;
}
`,
      explain:
        'Một lần DFS, mỗi đỉnh vào và ra stack đúng một lần: `O(V + E)`. Điều kiện `inStack[v]` là chỗ hay sai nhất.',
    },
  ],
};

export default content;
