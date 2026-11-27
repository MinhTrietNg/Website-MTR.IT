import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'lca',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Trên cây có gốc, **tổ tiên chung gần nhất (Lowest Common Ancestor, LCA)** của `u` và `v` là đỉnh sâu nhất vừa là tổ tiên của `u` vừa là tổ tiên của `v`. LCA giúp tính khoảng cách giữa hai đỉnh: `dist(u, v) = d[u] + d[v] - 2 * d[lca]`.',
        },
        {
          type: 'p',
          text: 'Kỹ thuật **nhảy nhị phân (binary lifting)**: lưu `up[k][u]` là tổ tiên cách `u` đúng `2^k` bước. Muốn nhảy `x` bước, tách `x` thành tổng các lũy thừa của 2. Để tìm LCA: đưa hai đỉnh về cùng độ sâu, rồi cùng nhảy lên những bước lớn nhất mà vẫn chưa gặp nhau.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'DFS/BFS từ gốc để tính độ sâu `d[u]` và `up[0][u]` (cha trực tiếp; cha của gốc là chính gốc).',
            'Tính `up[k][u] = up[k-1][ up[k-1][u] ]` với `k` từ 1 đến `LOG - 1`.',
            'Truy vấn `lca(u, v)`: giả sử `d[u] >= d[v]`, nhảy `u` lên `d[u] - d[v]` bước.',
            'Nếu `u == v` thì trả về `u`. Ngược lại, với `k` từ lớn đến nhỏ, nếu `up[k][u] != up[k][v]` thì nhảy cả hai.',
            'Kết quả là `up[0][u]`. Tiền xử lý `O(n log n)`, mỗi truy vấn `O(log n)`.',
          ],
        },
      ],
    },
    {
      heading: 'Nâng cao: LCA O(1) mỗi truy vấn và cộng trên đường đi',
      blocks: [
        {
          type: 'p',
          text: 'Khi số truy vấn rất lớn (cỡ `10^6` tới `10^7`), `O(log n)` mỗi truy vấn kèm truy cập bộ nhớ ngẫu nhiên trên bảng `up` dễ quá thời gian. Cách khắc phục: đưa LCA về **RMQ (min trên đoạn)** rồi trả lời bằng sparse table trong `O(1)`.',
        },
        {
          type: 'steps',
          items: [
            'DFS (viết bằng stack) đánh số thứ tự thăm `tin[u]` từ 0 và đặt `ord[tin[u]] = u`.',
            'Với `u != v` và `tin[u] < tin[v]`: trong các đỉnh có thứ tự thuộc `(tin[u], tin[v]]`, lấy đỉnh `w` có độ sâu nhỏ nhất. Khi đó `lca(u, v) = par[w]`.',
            'Dựng sparse table trên mảng `ord` (so sánh theo độ sâu `d[]`): tiền xử lý `O(n log n)`, mỗi truy vấn `O(1)`.',
          ],
        },
        {
          type: 'callout',
          tone: 'info',
          title: 'Vì sao đúng',
          text: 'Nếu `u` là tổ tiên của `v` thì mọi đỉnh trong `(tin[u], tin[v]]` nằm trong cây con của `u`; con của `u` trên đường xuống `v` nằm trong đoạn nên đỉnh nông nhất có độ sâu `d[u] + 1`, tức là **một con nào đó** của `u` (không nhất thiết là con chứa `v` nếu nhiều đỉnh cùng độ sâu), và cha của nó luôn là `u`. Ngược lại, gọi `c` là con của `lca` chứa `v`: `tin[c]` nằm trong đoạn, và đoạn không chứa `lca` hay tổ tiên của nó, nên đỉnh nông nhất có độ sâu `d[lca] + 1` và cha là `lca`.',
        },
        {
          type: 'p',
          text: '**Cộng trên đường đi (mảng hiệu trên cây).** Cần cộng `x` cho mọi đỉnh trên đường `u`–`v` và chỉ hỏi kết quả ở cuối: đặt `w = lca(u, v)`, làm `cnt[u] += x`, `cnt[v] += x`, `cnt[w] -= x`, `cnt[par[w]] -= x` (bỏ bước cuối nếu `w` là gốc). Sau đó cộng dồn từ lá lên gốc (duyệt ngược thứ tự BFS, `cnt[par[u]] += cnt[u]`): giá trị của mỗi đỉnh là tổng `cnt` trong cây con của nó. Đây là cách giải bài Counting Paths.',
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
          text: 'Chọn `LOG = 18` cho `n <= 2 * 10^5` (vì `2^18 > 2 * 10^5`). Dùng BFS để tính cha và độ sâu thì tránh được tràn stack trên cây dạng đường thẳng.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Phải gán `up[0][root] = root` (không để 0), nếu không bước nhảy có thể rơi ra ngoài cây. Duyệt `k` **từ lớn xuống nhỏ** ở bước nhảy đồng thời. Khoảng cách có trọng số thì dùng `long long`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'LCA bằng nhảy nhị phân',
      source: `// Input: n q, n-1 dòng "u v" (cạnh của cây, gốc là 1), rồi q dòng "u v"
// Output: với mỗi truy vấn in LCA(u, v) và khoảng cách (số cạnh) giữa u, v
#include <bits/stdc++.h>
using namespace std;

const int N = 200005, LOG = 18;
int n, q;
vector<int> adj[N];
int up[LOG][N], d[N];

int lca(int u, int v) {
    if (d[u] < d[v]) swap(u, v);
    int diff = d[u] - d[v];
    for (int k = 0; k < LOG; k++)
        if (diff >> k & 1) u = up[k][u];        // đưa u lên cùng độ sâu
    if (u == v) return u;
    for (int k = LOG - 1; k >= 0; k--)          // nhảy từ bước lớn xuống nhỏ
        if (up[k][u] != up[k][v]) u = up[k][u], v = up[k][v];
    return up[0][u];
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> q;
    for (int i = 0; i < n - 1; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    vector<int> order = {1};                    // BFS từ gốc, tránh đệ quy sâu
    vector<bool> vis(n + 1, false);
    vis[1] = true; up[0][1] = 1; d[1] = 0;
    for (int i = 0; i < (int)order.size(); i++) {
        int u = order[i];
        for (int v : adj[u]) if (!vis[v]) {
            vis[v] = true; up[0][v] = u; d[v] = d[u] + 1;
            order.push_back(v);
        }
    }
    for (int k = 1; k < LOG; k++)
        for (int u = 1; u <= n; u++) up[k][u] = up[k - 1][up[k - 1][u]];
    while (q--) {
        int u, v;
        cin >> u >> v;
        int w = lca(u, v);
        cout << w << " " << d[u] + d[v] - 2 * d[w] << "\\n";
    }
    return 0;
}
`,
      explain:
        'Tiền xử lý `O(n log n)`, mỗi truy vấn `O(log n)`. Nhớ gán cha của gốc là chính nó.',
    },
    {
      title: 'LCA O(1) mỗi truy vấn: thứ tự DFS + sparse table',
      source: `// Input: n q, n-1 dòng "u v" (cây, gốc là 1), rồi q dòng "u v"
// Output: lca(u, v) cho mỗi truy vấn. Tiền xử lý O(n log n), truy vấn O(1)
#include <bits/stdc++.h>
using namespace std;

const int N = 200005, LOG = 18;
int n, q, timer_ = 0;
vector<int> adj[N];
int par[N], d[N], tin[N], ord_[N], lg[N];
int st[LOG][N]; // st[k][i]: đỉnh nông nhất trong ord_[i .. i + 2^k - 1]

int shallower(int a, int b) { return d[a] < d[b] ? a : b; }

int lca(int u, int v) {
    if (u == v) return u;
    int l = tin[u], r = tin[v];
    if (l > r) swap(l, r);
    l++;                                  // xét đoạn (tin[u], tin[v]]
    int k = lg[r - l + 1];
    return par[shallower(st[k][l], st[k][r - (1 << k) + 1])];
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> q;
    for (int i = 0; i < n - 1; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    vector<int> stk = {1};                // DFS bằng stack: không tràn stack
    par[1] = 0; d[1] = 0;
    while (!stk.empty()) {
        int u = stk.back(); stk.pop_back();
        tin[u] = timer_; ord_[timer_++] = u;
        for (int v : adj[u]) if (v != par[u]) {
            par[v] = u; d[v] = d[u] + 1;
            stk.push_back(v);
        }
    }
    lg[1] = 0;
    for (int i = 2; i <= n; i++) lg[i] = lg[i / 2] + 1;
    for (int i = 0; i < n; i++) st[0][i] = ord_[i];
    for (int k = 1; (1 << k) <= n; k++)
        for (int i = 0; i + (1 << k) <= n; i++)
            st[k][i] = shallower(st[k - 1][i], st[k - 1][i + (1 << (k - 1))]);
    while (q--) {
        int u, v;
        cin >> u >> v;
        cout << lca(u, v) << "\\n";
    }
    return 0;
}
`,
      explain:
        'Thứ tự thăm bằng stack vẫn là thứ tự DFS hợp lệ: khi lấy `u` ra, cả cây con của `u` được thăm xong trước các đỉnh còn nằm dưới trong stack, nên mỗi cây con là một đoạn `tin` liên tiếp. Tiền xử lý `O(n log n)`, mỗi truy vấn `O(1)` và không có vòng nhảy nào, phù hợp khi số truy vấn lên tới `10^7` (khi đó cần đọc dữ liệu thật nhanh, hoặc đề sinh truy vấn bằng công thức).',
    },
  ],
};

export default content;
