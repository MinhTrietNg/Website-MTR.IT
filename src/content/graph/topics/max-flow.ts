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
          text: 'Luồng cực đại ít xuất hiện ở kỳ thi HSG cấp thành phố; nên học sau khi đã vững BFS, DFS và cặp ghép.',
        },
        {
          type: 'p',
          text: 'Mạng luồng (flow network) là đồ thị có hướng, mỗi cạnh có **sức chứa (capacity)**. Bài toán **luồng cực đại (maximum flow)** hỏi: đẩy được nhiều nhất bao nhiêu đơn vị từ nguồn `s` tới đích `t`, sao cho luồng trên mỗi cạnh không vượt sức chứa? Ví dụ: lượng nước tối đa qua hệ thống ống.',
        },
        {
          type: 'p',
          text: 'Ý tưởng: lặp tìm đường từ `s` tới `t` trên **đồ thị thặng dư (residual graph)** rồi đẩy luồng theo đường đó. Mỗi cạnh có thêm cạnh ngược để có thể "rút lại" luồng đã đẩy nhầm. Dinic tăng tốc bằng cách chia lớp bằng BFS rồi đẩy nhiều đường cùng lúc bằng DFS.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Mỗi cạnh `u -> v` sức chứa `c` lưu kèm cạnh ngược `v -> u` sức chứa 0.',
            'BFS từ `s` trên các cạnh còn sức chứa, gán `level[v]`. Nếu không tới được `t` thì dừng.',
            'DFS từ `s`, chỉ đi theo cạnh `level[v] == level[u] + 1`; mỗi lần đẩy `f` đơn vị thì cạnh giảm `f`, cạnh ngược tăng `f`.',
            'Cộng luồng tìm được vào đáp án, quay lại bước 2. Độ phức tạp `O(V^2 * E)`.',
          ],
        },
        {
          type: 'table',
          headers: ['Thuật toán', 'Cách tìm đường', 'Độ phức tạp'],
          rows: [
            ['Ford-Fulkerson', 'DFS bất kỳ', '`O(E * F)`, `F` là giá trị luồng'],
            ['Edmonds-Karp', 'BFS đường ngắn nhất', '`O(V * E^2)`'],
            ['Dinic', 'BFS chia lớp + DFS', '`O(V^2 * E)`'],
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
          text: 'Lưu cạnh trong mảng, cạnh `i` và cạnh ngược `i ^ 1` đứng cạnh nhau. Định lý **lát cắt cực tiểu (min-cut)**: luồng cực đại bằng tổng sức chứa nhỏ nhất của tập cạnh cần cắt để tách `s` khỏi `t`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên cạnh ngược làm thuật toán cho kết quả nhỏ hơn đáp án. Tổng luồng có thể lớn, dùng `long long`. Dinic cần mảng `it[u]` để không duyệt lại cạnh đã bão hòa.',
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
        'Độ phức tạp `O(V^2 * E)`, thực tế chạy nhanh hơn nhiều. Cạnh ngược lưu ở vị trí `id ^ 1` nên phải thêm cạnh theo cặp.',
    },
  ],
};

export default content;
