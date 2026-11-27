import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'shortest-path-modeling',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Nhiều bài đường đi ngắn nhất không cho sẵn đồ thị chuẩn: được dùng phép đặc biệt tối đa `k` lần, phải nhớ hướng đang đi, hay phải nhặt đủ vài chìa khóa. Cách giải chung: **đưa thông tin cần nhớ vào trong đỉnh**. Đỉnh mới là cặp `(u, j)` với `j` là trạng thái thêm; cạnh mới là các bước chuyển hợp lệ. Sau đó chạy BFS, 0-1 BFS hoặc Dijkstra như bình thường.',
        },
        {
          type: 'p',
          text: 'Ví dụ: được miễn phí tối đa `k = 1` con đường. Đi cạnh `u → v` trọng số 5 sinh ra hai cạnh: `(u, 0) → (v, 0)` tốn 5 và `(u, 0) → (v, 1)` tốn 0. Đáp án là `min(dist[t][0], dist[t][1])`. Đồ thị có `n·(k+1)` đỉnh.',
        },
        {
          type: 'p',
          text: 'Một nhóm câu hỏi khác dựa trên hai mảng: `ds` (khoảng cách từ `s`, Dijkstra xuôi) và `dt` (khoảng cách tới `t`, Dijkstra trên **đồ thị ngược**). Gọi `D = ds[t]`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Chạy Dijkstra từ `s` lấy `ds` và `cs` (số đường ngắn nhất từ `s`): khi `ds[u] + w < ds[v]` thì gán `cs[v] = cs[u]`; khi bằng thì `cs[v] += cs[u]`.',
            'Đảo chiều mọi cạnh, chạy Dijkstra từ `t` lấy `dt` và `ct`.',
            'Cạnh `u → v` (trọng số `w`) nằm trên **một** đường ngắn nhất khi `ds[u] + w + dt[v] == D`.',
            'Đỉnh `v` nằm trên **mọi** đường ngắn nhất khi `ds[v] + dt[v] == D` và `cs[v] · ct[v] == cs[t]`.',
            'Nhiều nguồn (ví dụ khoảng cách tới trạm cứu hỏa gần nhất): đẩy mọi nguồn vào hàng đợi với `dist = 0` rồi chạy một lần.',
          ],
        },
        {
          type: 'table',
          headers: ['Đề bài nói', 'Đỉnh trạng thái', 'Thuật toán'],
          rows: [
            ['Được dùng phép đặc biệt tối đa `k` lần', '`(u, số lần đã dùng)`', 'Dijkstra trên `n·(k+1)` đỉnh'],
            ['Rẽ hướng tốn 1, đi thẳng tốn 0', '`(ô, hướng)`', '0-1 BFS'],
            ['Phải nhặt đủ `p ≤ 10` chìa khóa', '`(u, mask)`', 'BFS/Dijkstra trên `n·2^p` đỉnh'],
            ['Khoảng cách tới nguồn gần nhất', 'Giữ nguyên `u`', 'Dijkstra đa nguồn'],
          ],
        },
        {
          type: 'p',
          text: 'Chạy tay: cạnh `1→2, 1→3, 2→4, 3→4` cùng nặng 1 và `1→4` nặng 3, `s = 1, t = 4`. Có `D = 2`, `cs[4] = 2`. Đỉnh 2 có `cs·ct = 1 ≠ 2` nên không nằm trên mọi đường; chỉ đỉnh 1 và 4 thỏa. Cạnh `1→4` có `0 + 3 + 0 = 3 ≠ 2` nên không thuộc đường ngắn nhất nào.',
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
          text: 'Trước khi code, tự hỏi: "Muốn đi tiếp đúng luật, mình cần nhớ thêm gì?". Thứ đó chính là chiều thứ hai của đỉnh. Ước lượng ngay số đỉnh `n·(số trạng thái)` để biết có kịp thời gian không.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Số đường đi tăng rất nhanh, đề thường bắt lấy theo modulo; khi đó phép so sánh `cs[v] · ct[v] == cs[t]` có thể trùng nhầm, nên dùng hai modulo khác nhau nếu cần chắc chắn. Đếm đường đi chỉ đúng khi mọi cạnh có trọng số **dương**: cạnh nặng 0 có thể tạo vòng và số đường thành vô hạn.',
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
        'Hai lần Dijkstra, tổng `O((n + m) log m)`. Số đường được lấy theo modulo nên phép so sánh tích là kiểm tra theo modulo; muốn an toàn tuyệt đối thì dùng thêm modulo thứ hai.',
    },
  ],
};

export default content;
