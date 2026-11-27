import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'cycle-detection',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Chu trình (cycle) là đường đi xuất phát và kết thúc tại cùng một đỉnh. Nhiều bài cần phát hiện chu trình: kiểm tra phụ thuộc vòng, kiểm tra đồ thị có phải cây không, kiểm tra có sắp xếp tô-pô được không.',
        },
        {
          type: 'p',
          text: 'Với đồ thị có hướng, ta dùng DFS ba màu. Trắng là chưa thăm, xám là đang nằm trên đường DFS hiện tại, đen là đã duyệt xong. Gặp cạnh tới một đỉnh xám nghĩa là quay về một đỉnh đang mở, tức là có chu trình.',
        },
        {
          type: 'p',
          text: 'Với đồ thị vô hướng, gặp một đỉnh đã thăm mà không phải cha trực tiếp của đỉnh đang xét thì có chu trình. Cũng có thể dùng DSU.',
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
            'Khi gọi `dfs(u)`, gán `color[u] = 1` (xám).',
            'Với mỗi cạnh $u \\to v$: nếu $v$ xám thì có chu trình; nếu $v$ trắng thì ghi `par[v] = u` rồi gọi `dfs(v)`.',
            'Duyệt hết các cạnh đi ra từ $u$ thì gán `color[u] = 2` (đen). Gọi DFS từ mọi đỉnh còn trắng. Độ phức tạp $O(n + m)$, với $n$ là số đỉnh và $m$ là số cạnh.',
          ],
        },
        {
          type: 'table',
          headers: ['Loại đồ thị', 'Dấu hiệu có chu trình'],
          rows: [
            ['Có hướng', 'Có cạnh tới đỉnh đang xám (cạnh ngược)'],
            ['Vô hướng', 'Có cạnh tới đỉnh đã thăm khác cha, hoặc DSU gộp hai đỉnh đã cùng nhóm'],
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
          text: 'Để in chu trình, lưu mảng cha `par`. Khi gặp cạnh $u \\to v$ với $v$ xám, đi ngược từ $u$ theo `par` cho tới $v$.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Trên đồ thị có hướng, gặp cạnh tới đỉnh đen không có nghĩa là có chu trình; chỉ đỉnh xám mới báo hiệu chu trình. Vì vậy hai màu thăm và chưa thăm là không đủ. Đồ thị vô hướng có cạnh lặp thì cạnh lặp đó đã tạo một chu trình độ dài 2.',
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
        'DFS ba màu chạy trong $O(n + m)$. Chu trình in ra bắt đầu và kết thúc tại cùng một đỉnh.',
    },
  ],
};

export default content;
