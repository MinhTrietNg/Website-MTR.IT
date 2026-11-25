import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'mst-prim',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Prim cũng tìm cây khung nhỏ nhất (MST) như Kruskal, nhưng theo kiểu "mọc cây": bắt đầu từ một đỉnh, mỗi bước thêm vào cây **cạnh rẻ nhất** nối một đỉnh trong cây với một đỉnh ngoài cây.',
        },
        {
          type: 'p',
          text: 'Cách làm rất giống Dijkstra: `key[v]` là trọng số cạnh rẻ nhất nối `v` với cây hiện tại. Mỗi bước lấy đỉnh ngoài cây có `key` nhỏ nhất, đưa vào cây, rồi cập nhật `key` các đỉnh kề. Khác Dijkstra ở chỗ so sánh `w` chứ không phải `dist[u] + w`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Gán `key[v] = INF`, `key[1] = 0`, đẩy `{0, 1}` vào priority queue.',
            'Lấy `{k, u}` nhỏ nhất; nếu `u` đã trong cây thì bỏ qua, ngược lại đưa `u` vào cây và cộng `k` vào đáp án.',
            'Với mỗi cạnh `(u, v, w)` mà `v` chưa trong cây và `w < key[v]`: gán `key[v] = w`, đẩy `{w, v}` vào queue.',
            'Lặp đến khi queue rỗng. Độ phức tạp `O(E log V)`.',
          ],
        },
        {
          type: 'table',
          headers: ['Tiêu chí', 'Kruskal', 'Prim'],
          rows: [
            ['Cách làm', 'Xét cạnh tăng dần, dùng DSU', 'Mọc cây từ một đỉnh, dùng heap'],
            ['Độ phức tạp', '`O(E log E)`', '`O(E log V)` hoặc `O(V^2)` với ma trận'],
            ['Hợp với', 'Đồ thị thưa, danh sách cạnh', 'Đồ thị dày, ma trận kề'],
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
          text: 'Với đồ thị đầy đủ (ví dụ `n` điểm trên mặt phẳng, cạnh là khoảng cách), dùng Prim `O(V^2)` không heap: mỗi bước quét tìm đỉnh có `key` nhỏ nhất.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Phải đếm số đỉnh đã vào cây: nếu nhỏ hơn `n` thì đồ thị không liên thông. Tổng trọng số dùng `long long`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Prim với priority queue',
      source: `// Input: n m, tiếp theo m dòng "u v w" (cạnh vô hướng, đỉnh từ 1)
// Output: tổng trọng số cây khung nhỏ nhất, hoặc -1 nếu không liên thông
#include <bits/stdc++.h>
using namespace std;

typedef long long ll;
const int N = 200005;
const ll INF = 1e18;
int n, m;
vector<pair<int, int>> adj[N];
ll key_[N];
bool inTree[N];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> m;
    for (int i = 0; i < m; i++) {
        int u, v, w;
        cin >> u >> v >> w;
        adj[u].push_back({v, w});
        adj[v].push_back({u, w});
    }
    fill(key_, key_ + n + 1, INF);
    priority_queue<pair<ll, int>, vector<pair<ll, int>>, greater<pair<ll, int>>> pq;
    key_[1] = 0;
    pq.push({0, 1});
    ll total = 0;
    int cnt = 0;
    while (!pq.empty()) {
        auto [k, u] = pq.top(); pq.pop();
        if (inTree[u]) continue;
        inTree[u] = true;             // đưa u vào cây
        total += k; cnt++;
        for (auto [v, w] : adj[u])
            if (!inTree[v] && w < key_[v]) {  // so sánh w, không cộng dồn
                key_[v] = w;
                pq.push({w, v});
            }
    }
    if (cnt < n) cout << -1 << "\\n";
    else cout << total << "\\n";
    return 0;
}
`,
      explain:
        'Độ phức tạp `O(E log V)`. Biến đếm `cnt` giúp phát hiện đồ thị không liên thông.',
    },
  ],
};

export default content;
