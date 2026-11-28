import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'min-cost-flow',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Mỗi cạnh $u \\to v$ của mạng luồng có thêm chi phí (cost) $w$: đẩy $f$ đơn vị qua cạnh thì tốn $f \\cdot w$. Bài toán **luồng chi phí nhỏ nhất (min-cost flow)** hỏi: đẩy $k$ đơn vị (hoặc luồng cực đại) từ $s$ tới $t$ với tổng chi phí nhỏ nhất bằng bao nhiêu.',
        },
        {
          type: 'p',
          text: 'Cách làm quen thuộc là **đường tăng luồng ngắn nhất (successive shortest path)**: mỗi lượt, tìm đường từ $s$ tới $t$ trên đồ thị thặng dư sao cho tổng chi phí nhỏ nhất, rồi đẩy luồng theo đường đó. Cạnh ngược có chi phí $-w$, vì rút lại một đơn vị luồng thì được hoàn lại $w$. Do có cạnh âm, đường ngắn nhất phải tìm bằng Bellman-Ford (SPFA), hoặc bằng Dijkstra sau khi đổi trọng số bằng thế năng.',
        },
        {
          type: 'p',
          text: 'Bài ghép cặp có chi phí đưa được về dạng này, ví dụ bài phân công $n$ người, $n$ việc, người $i$ làm việc $j$ tốn $c_{i,j}$. Nối $s$ tới mỗi người và mỗi việc tới $t$ bằng cạnh sức chứa 1, chi phí 0. Nối người $i$ tới việc $j$ bằng cạnh sức chứa 1, chi phí $c_{i,j}$. Luồng cực đại bằng $n$, và chi phí nhỏ nhất của nó là cách phân công rẻ nhất.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Mỗi cạnh $u \\to v$ có sức chứa $c$, chi phí $w$ được lưu kèm cạnh ngược $v \\to u$ có sức chứa 0, chi phí $-w$.',
            'Tính thế năng ban đầu $h[v]$ bằng Bellman-Ford, coi như có một đỉnh ảo nối tới mọi đỉnh với chi phí 0. Bước này cần đồ thị ban đầu không có chu trình âm.',
            'Chạy Dijkstra từ $s$ với chi phí rút gọn $w + h[u] - h[v]$, chỉ trên cạnh còn sức chứa. Nếu không tới được $t$ thì dừng.',
            'Với mỗi đỉnh $v$ tới được, cộng $d[v]$ vào $h[v]$. Lần theo đường từ $t$ về $s$ để lấy $f$ là sức chứa dư nhỏ nhất, không vượt quá lượng còn phải đẩy. Đẩy $f$ đơn vị, cộng $f$ nhân chi phí thật của đường vào đáp án.',
            'Quay lại bước 3 cho tới khi đủ $k$ đơn vị hoặc hết đường.',
          ],
        },
        {
          type: 'math',
          tex: 'w_h(u, v) = w(u, v) + h[u] - h[v] \\ge 0',
          caption: 'Chi phí rút gọn theo thế năng',
        },
        {
          type: 'p',
          text: 'Mọi đường từ $s$ tới $t$ có tổng chi phí rút gọn bằng tổng chi phí thật cộng $h[s] - h[t]$, một hằng số. Vì vậy đường ngắn nhất theo hai cách tính là một. Chạy tay trên mạng 4 đỉnh, $s = 1$, $t = 4$, mỗi cạnh có sức chứa 1, chi phí: $1 \\to 2$ là 1, $1 \\to 3$ là 3, $2 \\to 3$ là 1, $2 \\to 4$ là 3, $3 \\to 4$ là 1.',
        },
        {
          type: 'table',
          headers: ['Lượt', 'Đường ngắn nhất', 'Chi phí đường', 'Luồng', 'Tổng chi phí'],
          rows: [
            ['1', '$1 \\to 2 \\to 3 \\to 4$', '$1 + 1 + 1 = 3$', '1', '3'],
            ['2', '$1 \\to 3 \\to 2 \\to 4$ (cạnh ngược $3 \\to 2$)', '$3 - 1 + 3 = 5$', '2', '8'],
            ['3', 'Không còn đường: cạnh $1 \\to 2$, $1 \\to 3$ đã đầy', 'Không có', '2', '8'],
          ],
        },
        {
          type: 'p',
          text: 'Lượt 2 rút lại luồng trên cạnh $2 \\to 3$. Kết quả cuối là hai đường $1 \\to 2 \\to 4$ và $1 \\to 3 \\to 4$, mỗi đường tốn 4, tổng 8.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo mô hình hóa',
          text: 'Muốn **tổng lợi nhuận lớn nhất** thì đặt chi phí là $-p$ rồi lấy đối của đáp án. Nếu không bắt buộc ghép hết, dừng ngay khi đường ngắn nhất có chi phí không âm. Mỗi đỉnh chỉ được dùng một lần thì tách đỉnh $v$ thành $v_{\\mathit{in}} \\to v_{\\mathit{out}}$ với sức chứa 1.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Dijkstra thường chạy sai khi có cạnh âm, kể cả cạnh ngược; phải dùng thế năng hoặc SPFA. Chỉ cộng $d[v]$ vào $h[v]$ với đỉnh tới được. Tổng chi phí có thể tới $k \\cdot n \\cdot \\max w$, nên dùng `long long`.',
        },
        {
          type: 'p',
          text: 'Mỗi lượt tăng ít nhất 1 đơn vị luồng, nên có tối đa $F$ lượt với $F$ là giá trị luồng. Dùng Dijkstra thì mỗi lượt mất $O(m \\log n)$; dùng SPFA thì trường hợp xấu mất $O(n m)$ mỗi lượt nhưng code ngắn hơn. Với bài phân công $n \\le 200$, có $F = n$ lượt trên đồ thị cỡ $n^2$ cạnh, chạy kịp.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Luồng chi phí nhỏ nhất bằng Dijkstra với thế năng',
      source: `// Input: n m s t k, tiếp theo m dòng "u v c w" (cạnh có hướng, sức chứa c,
//   chi phí w cho mỗi đơn vị, đỉnh từ 1). w có thể âm nhưng không có chu trình âm.
// Output: "flow cost": đẩy tối đa k đơn vị từ s tới t với tổng chi phí nhỏ nhất
#include <bits/stdc++.h>
using namespace std;

typedef long long ll;
const ll INF = LLONG_MAX / 4;
struct Edge { int v; ll cap, cost; };
int n, m, s, t;
ll k;
vector<Edge> e;                   // cạnh i và cạnh ngược i ^ 1
vector<vector<int>> adj;
vector<ll> h, d;                  // h: thế năng, d: khoảng cách theo chi phí rút gọn
vector<int> pe;                   // pe[v]: cạnh đi vào v trên đường ngắn nhất

void addEdge(int u, int v, ll c, ll w) {
    adj[u].push_back(e.size()); e.push_back({v, c, w});
    adj[v].push_back(e.size()); e.push_back({u, 0, -w});
}

// Bellman-Ford từ một đỉnh ảo nối mọi đỉnh với chi phí 0
void initPotential() {
    h.assign(n + 1, 0);
    for (int it = 0; it < n; it++) {
        bool changed = false;
        for (int u = 1; u <= n; u++)
            for (int id : adj[u])
                if (e[id].cap > 0 && h[u] + e[id].cost < h[e[id].v]) {
                    h[e[id].v] = h[u] + e[id].cost;
                    changed = true;
                }
        if (!changed) break;
    }
}

bool dijkstra() {
    d.assign(n + 1, INF);
    pe.assign(n + 1, -1);
    priority_queue<pair<ll, int>, vector<pair<ll, int>>, greater<pair<ll, int>>> pq;
    d[s] = 0;
    pq.push({0, s});
    while (!pq.empty()) {
        auto [du, u] = pq.top();
        pq.pop();
        if (du != d[u]) continue;
        for (int id : adj[u]) {
            int v = e[id].v;
            ll w = e[id].cost + h[u] - h[v];  // chi phí rút gọn, luôn >= 0
            if (e[id].cap > 0 && d[u] + w < d[v]) {
                d[v] = d[u] + w;
                pe[v] = id;
                pq.push({d[v], v});
            }
        }
    }
    if (d[t] == INF) return false;
    for (int v = 1; v <= n; v++)
        if (d[v] < INF) h[v] += d[v];     // chỉ cập nhật đỉnh tới được
    return true;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> m >> s >> t >> k;
    adj.assign(n + 1, {});
    for (int i = 0; i < m; i++) {
        int u, v; ll c, w;
        cin >> u >> v >> c >> w;
        addEdge(u, v, c, w);
    }
    initPotential();
    ll flow = 0, cost = 0;
    while (flow < k && dijkstra()) {
        ll f = k - flow;
        for (int v = t; v != s; v = e[pe[v] ^ 1].v)  // e[pe[v] ^ 1].v là đỉnh trước v
            f = min(f, e[pe[v]].cap);
        for (int v = t; v != s; v = e[pe[v] ^ 1].v) {
            e[pe[v]].cap -= f;
            e[pe[v] ^ 1].cap += f;
            cost += f * e[pe[v]].cost;
        }
        flow += f;
    }
    cout << flow << " " << cost << "\\n";
    return 0;
}
`,
      explain:
        'Bellman-Ford ban đầu mất $O(n m)$, sau đó mỗi lượt Dijkstra mất $O(m \\log n)$, tổng cộng $O(n m + F m \\log n)$ với $F$ là luồng đẩy được. Muốn luồng cực đại chi phí nhỏ nhất thì cho $k$ rất lớn, ví dụ $10^{18}$.',
    },
  ],
};

export default content;
