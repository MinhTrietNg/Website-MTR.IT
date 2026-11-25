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
  ],
};

export default content;
