import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'mst-prim',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Prim cũng tìm cây khung nhỏ nhất (MST) như Kruskal, nhưng cho cây lớn dần từ một đỉnh. Mỗi bước, Prim thêm vào cây cạnh rẻ nhất nối một đỉnh trong cây với một đỉnh ngoài cây.',
        },
        {
          type: 'p',
          text: 'Cách cài đặt giống Dijkstra. Gọi $\\mathit{key}[v]$ là trọng số của cạnh rẻ nhất nối $v$ với cây hiện tại. Mỗi bước lấy đỉnh ngoài cây có $\\mathit{key}$ nhỏ nhất, đưa vào cây, rồi cập nhật $\\mathit{key}$ của các đỉnh kề. Điểm khác là Prim so sánh $w$ với $\\mathit{key}[v]$, còn Dijkstra so sánh $\\mathit{dist}[u] + w$ với $\\mathit{dist}[v]$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Khởi tạo $\\mathit{key}[v] = +\\infty$ với mọi $v$, riêng $\\mathit{key}[1] = 0$. Đẩy cặp $(0, 1)$ vào hàng đợi ưu tiên (priority queue).',
            'Lấy ra cặp $(k, u)$ có $k$ nhỏ nhất. Nếu $u$ đã ở trong cây thì bỏ qua; ngược lại đưa $u$ vào cây và cộng $k$ vào đáp án.',
            'Với mỗi cạnh $(u, v)$ trọng số $w$ mà $v$ chưa ở trong cây và $w < \\mathit{key}[v]$, gán `key[v] = w` rồi đẩy cặp $(w, v)$ vào hàng đợi.',
            'Lặp đến khi hàng đợi rỗng.',
          ],
        },
        {
          type: 'p',
          text: 'Với $n$ đỉnh và $m$ cạnh, độ phức tạp là $O(m \\log n)$. Ở đây $\\log n$ là logarit cơ số 2 của $n$, bằng khoảng 17 khi $n = 10^5$.',
        },
        {
          type: 'table',
          headers: ['Tiêu chí', 'Kruskal', 'Prim'],
          rows: [
            ['Cách làm', 'Xét cạnh tăng dần, dùng DSU', 'Cho cây lớn dần từ một đỉnh, dùng heap'],
            ['Độ phức tạp', '$O(m \\log m)$', '$O(m \\log n)$, hoặc $O(n^2)$ với ma trận kề'],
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
          text: 'Với đồ thị đầy đủ, ví dụ $n$ điểm trên mặt phẳng với trọng số cạnh là khoảng cách, dùng Prim $O(n^2)$ không cần heap. Mỗi bước quét qua mọi đỉnh ngoài cây để tìm đỉnh có $\\mathit{key}$ nhỏ nhất.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Phải đếm số đỉnh đã vào cây: nếu ít hơn $n$ thì đồ thị không liên thông. Tổng trọng số lưu bằng `long long`.',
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
        'Độ phức tạp $O(m \\log n)$. Trong code, mảng $\\mathit{key}$ có tên `key_`. Biến đếm `cnt` giúp phát hiện đồ thị không liên thông.',
    },
  ],
};

export default content;
