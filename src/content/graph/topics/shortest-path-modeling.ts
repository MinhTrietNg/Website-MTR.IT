import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'shortest-path-modeling',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Nhiều bài đường đi ngắn nhất không cho sẵn đồ thị chuẩn. Đề có thể cho dùng một phép đặc biệt tối đa $k$ lần, bắt nhớ hướng đang đi, hay bắt nhặt đủ một số vật. Cách giải chung là đưa thông tin cần nhớ vào trong đỉnh.',
        },
        {
          type: 'p',
          text: 'Đỉnh mới là cặp $(u, j)$, trong đó $u$ là đỉnh cũ và $j$ là trạng thái cần nhớ thêm. Cạnh mới là các bước chuyển hợp lệ giữa hai trạng thái. Sau đó chạy BFS, 0-1 BFS hoặc Dijkstra như bình thường.',
        },
        {
          type: 'p',
          text: 'Ví dụ: được đi miễn phí tối đa $k = 1$ con đường. Cạnh $u \\to v$ có trọng số 5 sinh ra hai cạnh: $(u, 0) \\to (v, 0)$ tốn 5 và $(u, 0) \\to (v, 1)$ tốn 0. Đáp án là $\\min(\\mathit{dist}[t][0], \\mathit{dist}[t][1])$. Đồ thị mới có $n(k + 1)$ đỉnh.',
        },
        {
          type: 'p',
          text: 'Bảng dưới gom các dạng hay gặp.',
        },
        {
          type: 'table',
          headers: ['Đề bài nói', 'Đỉnh trạng thái', 'Thuật toán'],
          rows: [
            ['Được dùng phép đặc biệt tối đa $k$ lần', '$(u, j)$, $j$ là số lần đã dùng', 'Dijkstra trên $n(k + 1)$ đỉnh'],
            ['Rẽ hướng tốn 1, đi thẳng tốn 0', '(ô, hướng)', '0-1 BFS'],
            ['Phải nhặt đủ $p \\le 10$ vật', '$(u, \\mathit{mask})$, $\\mathit{mask}$ là tập vật đã nhặt', 'BFS hoặc Dijkstra trên $n \\cdot 2^p$ đỉnh'],
            ['Khoảng cách tới nguồn gần nhất', 'Giữ nguyên $u$', 'Dijkstra đa nguồn'],
          ],
        },
        {
          type: 'p',
          text: 'Dijkstra đa nguồn đẩy mọi nguồn vào hàng đợi với khoảng cách 0 rồi chạy một lần. Ví dụ: tính khoảng cách từ mỗi nhà tới trạm cứu hỏa gần nhất.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'p',
          text: 'Một nhóm câu hỏi khác dùng hai mảng khoảng cách. Mảng $\\mathit{ds}$ lưu khoảng cách từ $s$, tính bằng Dijkstra trên đồ thị gốc. Mảng $\\mathit{dt}$ lưu khoảng cách tới $t$, tính bằng Dijkstra từ $t$ trên **đồ thị ngược**, tức đồ thị có mọi cạnh đổi chiều. Gọi $D = \\mathit{ds}[t]$ là độ dài đường ngắn nhất từ $s$ tới $t$.',
        },
        {
          type: 'steps',
          items: [
            'Chạy Dijkstra từ $s$ để có $\\mathit{ds}$ và $\\mathit{cs}$, với $\\mathit{cs}[v]$ là số đường ngắn nhất từ $s$ tới $v$. Khi nới (relax) cạnh $u \\to v$ trọng số $w$: nếu $\\mathit{ds}[u] + w < \\mathit{ds}[v]$ thì gán `cs[v] = cs[u]`, nếu bằng nhau thì chạy `cs[v] += cs[u]`.',
            'Đảo chiều mọi cạnh rồi chạy Dijkstra từ $t$ để có $\\mathit{dt}$ và $\\mathit{ct}$.',
            'Cạnh $u \\to v$ trọng số $w$ nằm trên ít nhất một đường ngắn nhất khi $\\mathit{ds}[u] + w + \\mathit{dt}[v] = D$.',
            'Tích $\\mathit{cs}[v] \\cdot \\mathit{ct}[v]$ là số đường ngắn nhất đi qua $v$. Vì vậy đỉnh $v$ nằm trên mọi đường ngắn nhất khi $\\mathit{ds}[v] + \\mathit{dt}[v] = D$ và $\\mathit{cs}[v] \\cdot \\mathit{ct}[v] = \\mathit{cs}[t]$.',
          ],
        },
        {
          type: 'p',
          text: 'Chạy tay với $s = 1$, $t = 4$ và năm cạnh: $1 \\to 2$, $1 \\to 3$, $2 \\to 4$, $3 \\to 4$ cùng nặng 1, cạnh $1 \\to 4$ nặng 3. Ta có $D = 2$ và $\\mathit{cs}[4] = 2$.',
        },
        {
          type: 'p',
          text: 'Đỉnh 2 có $\\mathit{cs}[2] \\cdot \\mathit{ct}[2] = 1 \\ne 2$, nên không nằm trên mọi đường ngắn nhất. Chỉ đỉnh 1 và đỉnh 4 thỏa điều kiện. Cạnh $1 \\to 4$ có $\\mathit{ds}[1] + 3 + \\mathit{dt}[4] = 3 \\ne 2$, nên không thuộc đường ngắn nhất nào.',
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
          text: 'Trước khi code, tự hỏi: "Muốn đi tiếp đúng luật thì cần nhớ thêm gì?" Thông tin đó là thành phần thứ hai của đỉnh. Sau đó ước lượng số đỉnh, bằng $n$ nhân số trạng thái, để biết chương trình có chạy kịp không.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Số đường đi tăng theo hàm mũ nên đề thường bắt lấy theo modulo. Khi đó phép so sánh tích chỉ so số dư, nên có thể đúng nhầm. Để giảm khả năng trùng nhầm, kiểm tra thêm với một modulo thứ hai. Đếm đường đi chỉ đúng khi mọi cạnh có trọng số dương, vì cạnh nặng 0 có thể tạo chu trình và số đường thành vô hạn.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đếm đường đi ngắn nhất và tìm đỉnh nằm trên mọi đường ngắn nhất',
      source: `// Input: n m s t, rồi m dòng "u v w" (cạnh có hướng u -> v, w > 0)
// Output: D và số đường ngắn nhất (mod 1e9+7); dòng 2: các đỉnh nằm trên mọi đường ngắn nhất
#include <bits/stdc++.h>
using namespace std;

typedef long long ll;
const ll INF = LLONG_MAX / 4, MOD = 1000000007;
int n, m, s, t;

void dijkstra(int src, vector<vector<pair<int, ll>>>& g,
              vector<ll>& d, vector<ll>& cnt) {
    d.assign(n + 1, INF);
    cnt.assign(n + 1, 0);
    priority_queue<pair<ll, int>, vector<pair<ll, int>>, greater<>> pq;
    d[src] = 0; cnt[src] = 1;
    pq.push({0, src});
    while (!pq.empty()) {
        auto [du, u] = pq.top(); pq.pop();
        if (du != d[u]) continue;  // bản ghi cũ, bỏ qua
        for (auto [v, w] : g[u]) {
            if (du + w < d[v]) {            // tìm được đường ngắn hơn
                d[v] = du + w; cnt[v] = cnt[u];
                pq.push({d[v], v});
            } else if (du + w == d[v]) {    // thêm một cách đi cùng độ dài
                cnt[v] = (cnt[v] + cnt[u]) % MOD;
            }
        }
    }
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> m >> s >> t;
    vector<vector<pair<int, ll>>> g(n + 1), rg(n + 1);
    for (int i = 0; i < m; i++) {
        int u, v; ll w;
        cin >> u >> v >> w;
        g[u].push_back({v, w});
        rg[v].push_back({u, w});  // đồ thị ngược để tính khoảng cách tới t
    }
    vector<ll> ds, cs, dt, ct;
    dijkstra(s, g, ds, cs);
    dijkstra(t, rg, dt, ct);
    if (ds[t] == INF) { cout << -1 << "\\n"; return 0; }
    ll D = ds[t];
    cout << D << " " << cs[t] << "\\n";
    for (int v = 1; v <= n; v++) {
        if (ds[v] == INF || dt[v] == INF) continue;
        // v nằm trên mọi đường ngắn nhất: đi qua được và mọi cách đều qua v
        if (ds[v] + dt[v] == D && cs[v] * ct[v] % MOD == cs[t])
            cout << v << " ";
    }
    cout << "\\n";
    return 0;
}
`,
      explain:
        'Với $n$ đỉnh và $m$ cạnh, hai lần Dijkstra tốn tổng cộng $O((n + m) \\log m)$. Số đường lưu theo modulo `MOD`, nên câu lệnh `cs[v] * ct[v] % MOD == cs[t]` chỉ kiểm tra số dư. Dùng thêm một modulo thứ hai thì khả năng trùng nhầm giảm đi.',
    },
  ],
};

export default content;
