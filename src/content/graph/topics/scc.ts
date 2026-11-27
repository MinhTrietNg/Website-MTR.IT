import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'scc',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Trên đồ thị có hướng, **thành phần liên thông mạnh (strongly connected component, SCC)** là nhóm đỉnh lớn nhất mà hai đỉnh bất kỳ trong nhóm đi được tới nhau.',
        },
        {
          type: 'p',
          text: 'Gom mỗi SCC thành một đỉnh, ta được **đồ thị nén (condensation)**. Đồ thị nén luôn là DAG, nên dùng được sắp xếp tô-pô và quy hoạch động trên nó.',
        },
        {
          type: 'p',
          text: 'Thuật toán Tarjan chạy một lần DFS với hai mảng $\\mathit{num}$, $\\mathit{low}$ như bài cầu và khớp. Thuật toán dùng thêm một ngăn xếp (stack) chứa các đỉnh đã thăm nhưng chưa thuộc SCC nào. Khi $\\mathit{low}[u] = \\mathit{num}[u]$, đỉnh $u$ là gốc của một SCC, và ta lấy các đỉnh khỏi stack cho tới khi lấy ra $u$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'DFS từ $u$: gán `num[u] = low[u] = ++timer` và đẩy $u$ vào stack.',
            'Với cạnh $u \\to v$ mà $v$ chưa thăm: gọi `dfs(v)` rồi gán `low[u] = min(low[u], low[v])`.',
            'Nếu $v$ đã thăm và còn trong stack, tức chưa thuộc SCC nào, thì gán `low[u] = min(low[u], num[v])`.',
            'Sau khi duyệt hết các cạnh của $u$, nếu $\\mathit{low}[u] = \\mathit{num}[u]$ thì lấy đỉnh khỏi stack cho tới khi gặp $u$ và gán cho các đỉnh này cùng một mã SCC.',
            'Gọi DFS cho mọi đỉnh chưa thăm. Độ phức tạp là $O(n + m)$, với $n$ là số đỉnh, $m$ là số cạnh.',
          ],
        },
        {
          type: 'table',
          headers: ['Thuật toán', 'Số lần DFS', 'Đặc điểm'],
          rows: [
            ['Tarjan', '1', 'Dùng $\\mathit{num}$, $\\mathit{low}$ và stack; SCC ra theo thứ tự tô-pô ngược'],
            ['Kosaraju', '2', 'DFS trên đồ thị gốc để lấy thứ tự rời đỉnh, rồi DFS trên đồ thị đảo chiều cạnh'],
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
          text: 'Sau khi có mã $\\mathit{comp}[u]$, dựng đồ thị nén: với mỗi cạnh $u \\to v$ mà $\\mathit{comp}[u] \\ne \\mathit{comp}[v]$, thêm một cạnh từ SCC của $u$ tới SCC của $v$. Mã SCC của Tarjan đã là thứ tự tô-pô ngược của đồ thị nén.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Chỉ cập nhật $\\mathit{low}$ qua đỉnh còn trong stack; quên điều kiện này sẽ gộp nhầm các SCC khác nhau. Gán `comp[v]` (hoặc `inStack[v] = false`) ngay khi lấy đỉnh khỏi stack.',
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
        'Chương trình chạy một lần DFS, mỗi đỉnh vào và ra stack đúng một lần, nên độ phức tạp là $O(n + m)$. Điều kiện `inStack[v]` là chỗ hay sai nhất.',
    },
  ],
};

export default content;
