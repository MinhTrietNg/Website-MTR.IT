import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'cycle-detection',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Chu trình (cycle) là đường đi xuất phát và kết thúc tại cùng một đỉnh. Phát hiện chu trình cần cho nhiều bài: kiểm tra phụ thuộc vòng, kiểm tra một đồ thị có phải cây không, kiểm tra sắp xếp topo được không.',
        },
        {
          type: 'p',
          text: 'Với đồ thị **có hướng**, dùng DFS ba màu: trắng (chưa thăm), xám (đang nằm trên đường DFS hiện tại), đen (đã xong). Gặp cạnh tới đỉnh **xám** nghĩa là quay về một đỉnh đang mở, tức có chu trình. Với đồ thị **vô hướng**, gặp đỉnh đã thăm mà không phải cha trực tiếp là có chu trình (hoặc dùng DSU).',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Gán `color[v] = 0` (trắng) cho mọi đỉnh.',
            '`dfs(u)`: gán `color[u] = 1` (xám).',
            'Với cạnh `u -> v`: nếu `color[v] == 1` thì có chu trình; nếu `color[v] == 0` thì ghi `par[v] = u` và gọi `dfs(v)`.',
            'Duyệt xong thì gán `color[u] = 2` (đen). Gọi DFS cho mọi đỉnh trắng. Độ phức tạp `O(V + E)`.',
          ],
        },
        {
          type: 'table',
          headers: ['Loại đồ thị', 'Dấu hiệu có chu trình'],
          rows: [
            ['Có hướng', 'Cạnh tới đỉnh đang xám (cạnh ngược)'],
            ['Vô hướng', 'Cạnh tới đỉnh đã thăm khác cha; hoặc DSU gộp hai đỉnh đã cùng nhóm'],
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
          text: 'Để in chu trình, lưu `par[]`; khi gặp cạnh `u -> v` với `v` xám thì đi ngược từ `u` theo `par` tới `v`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Trên đồ thị có hướng, gặp đỉnh **đen** không phải là chu trình; chỉ đỉnh xám mới đúng. Hai màu (thăm/chưa thăm) là không đủ. Đồ thị vô hướng có cạnh lặp thì cạnh lặp đã là chu trình độ dài 2.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Tìm và in một chu trình trên đồ thị có hướng',
      source: `// Input: n m, tiếp theo m dòng "u v" (cạnh có hướng u -> v, đỉnh từ 1)
// Output: NO nếu không có chu trình, ngược lại YES và các đỉnh của một chu trình
#include <bits/stdc++.h>
using namespace std;

const int N = 200005;
int n, m, cycStart = -1, cycEnd = -1;
vector<int> adj[N];
int color[N], par[N];

bool dfs(int u) {
    color[u] = 1;                         // xám: đang trên đường DFS
    for (int v : adj[u]) {
        if (color[v] == 1) { cycStart = v; cycEnd = u; return true; }
        if (color[v] == 0) { par[v] = u; if (dfs(v)) return true; }
    }
    color[u] = 2;                         // đen: đã xong
    return false;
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
        if (color[u] == 0 && dfs(u)) break;
    if (cycStart == -1) { cout << "NO\\n"; return 0; }
    vector<int> cyc = {cycStart};
    for (int v = cycEnd; v != cycStart; v = par[v]) cyc.push_back(v);
    cyc.push_back(cycStart);
    reverse(cyc.begin(), cyc.end());
    cout << "YES\\n";
    for (int i = 0; i < (int)cyc.size(); i++) cout << cyc[i] << " \\n"[i + 1 == (int)cyc.size()];
    return 0;
}
`,
      explain:
        'DFS ba màu chạy `O(V + E)`. Chu trình in ra bắt đầu và kết thúc tại cùng một đỉnh.',
    },
  ],
};

export default content;
