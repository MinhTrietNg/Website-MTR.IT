import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'max-flow',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'callout',
          tone: 'info',
          title: 'Phần nâng cao',
          text: 'Luồng cực đại ít xuất hiện ở kỳ thi HSG cấp thành phố. Nên học phần này sau khi đã vững BFS, DFS và cặp ghép.',
        },
        {
          type: 'p',
          text: 'Mạng luồng (flow network) là đồ thị có hướng, mỗi cạnh có một sức chứa (capacity). Bài toán **luồng cực đại (maximum flow)** hỏi đẩy được nhiều nhất bao nhiêu đơn vị từ nguồn $s$ tới đích $t$. Luồng trên mỗi cạnh không được vượt quá sức chứa của cạnh đó. Ví dụ: lượng nước lớn nhất chảy được qua một hệ thống ống.',
        },
        {
          type: 'p',
          text: 'Cách làm chung là lặp lại hai việc: tìm một đường từ $s$ tới $t$ trên **đồ thị thặng dư (residual graph)**, rồi đẩy luồng theo đường đó. Mỗi cạnh có thêm một cạnh ngược để rút lại phần luồng đã đẩy nhầm. Dinic tăng tốc bằng cách chia lớp bằng BFS, rồi dùng DFS đẩy nhiều đường trong một lượt.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Mỗi cạnh $u \\to v$ có sức chứa $c$ được lưu kèm cạnh ngược $v \\to u$ có sức chứa 0.',
            'BFS từ $s$ trên các cạnh còn sức chứa để gán $\\mathit{level}[v]$ cho từng đỉnh. Nếu không tới được $t$ thì dừng.',
            'DFS từ $s$, chỉ đi theo cạnh $u \\to v$ có $\\mathit{level}[v] = \\mathit{level}[u] + 1$. Mỗi lần đẩy $f$ đơn vị thì sức chứa của cạnh giảm $f$, sức chứa của cạnh ngược tăng $f$.',
            'Cộng luồng vừa tìm được vào đáp án rồi quay lại bước 2. Độ phức tạp $O(n^2 m)$, với $n$ là số đỉnh và $m$ là số cạnh.',
          ],
        },
        {
          type: 'table',
          headers: ['Thuật toán', 'Cách tìm đường', 'Độ phức tạp'],
          rows: [
            ['Ford-Fulkerson', 'DFS bất kỳ', '$O(m F)$, với $F$ là giá trị luồng'],
            ['Edmonds-Karp', 'BFS tìm đường ít cạnh nhất', '$O(n m^2)$'],
            ['Dinic', 'BFS chia lớp, rồi DFS', '$O(n^2 m)$'],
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
          text: 'Lưu cạnh trong một mảng sao cho cạnh có chỉ số $i$ và cạnh ngược của nó, chỉ số `i ^ 1`, đứng cạnh nhau. Định lý **lát cắt cực tiểu (min-cut)**: luồng cực đại bằng tổng sức chứa nhỏ nhất của một tập cạnh mà cắt đi thì tách được $s$ khỏi $t$.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên cạnh ngược thì thuật toán cho kết quả nhỏ hơn đáp án. Tổng luồng có thể lớn, nên dùng `long long`. Dinic cần mảng `it[u]` để không duyệt lại cạnh đã bão hòa.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Luồng cực đại bằng Dinic',
      source: `// Input: n m s t, tiếp theo m dòng "u v c" (cạnh có hướng sức chứa c, đỉnh từ 1)
// Output: giá trị luồng cực đại từ s tới t
#include <bits/stdc++.h>
using namespace std;

typedef long long ll;
const int N = 5005;
struct Edge { int v; ll cap; };
int n, m, s, t;
vector<Edge> e;                   // cạnh i và cạnh ngược i ^ 1
vector<int> adj[N];
int level[N], it[N];

void addEdge(int u, int v, ll c) {
    adj[u].push_back(e.size()); e.push_back({v, c});
    adj[v].push_back(e.size()); e.push_back({u, 0});
}

bool bfs() {
    fill(level, level + n + 1, -1);
    queue<int> q; q.push(s); level[s] = 0;
    while (!q.empty()) {
        int u = q.front(); q.pop();
        for (int id : adj[u])
            if (e[id].cap > 0 && level[e[id].v] == -1) {
                level[e[id].v] = level[u] + 1;
                q.push(e[id].v);
            }
    }
    return level[t] != -1;
}

ll dfs(int u, ll f) {
    if (u == t) return f;
    for (int &i = it[u]; i < (int)adj[u].size(); i++) {
        int id = adj[u][i], v = e[id].v;
        if (e[id].cap > 0 && level[v] == level[u] + 1) {
            ll got = dfs(v, min(f, e[id].cap));
            if (got > 0) {
                e[id].cap -= got;
                e[id ^ 1].cap += got;     // cạnh ngược cho phép rút lại luồng
                return got;
            }
        }
    }
    return 0;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> m >> s >> t;
    for (int i = 0; i < m; i++) {
        int u, v; ll c;
        cin >> u >> v >> c;
        addEdge(u, v, c);
    }
    ll flow = 0;
    while (bfs()) {                   // còn đường tăng luồng
        fill(it, it + n + 1, 0);
        while (ll f = dfs(s, LLONG_MAX)) flow += f;
    }
    cout << flow << "\\n";
    return 0;
}
`,
      explain:
        'Độ phức tạp $O(n^2 m)$, nhưng trên thực tế thường chạy nhanh hơn nhiều. Cạnh ngược nằm ở vị trí `id ^ 1`, nên phải thêm cạnh theo từng cặp.',
    },
  ],
};

export default content;
