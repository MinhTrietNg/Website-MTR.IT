import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'euler-tour',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Euler tour trên cây** (còn gọi là trải phẳng cây) ghi thứ tự DFS vào một mảng. Khi vào đỉnh $u$, ta gán cho nó số thứ tự $\\mathit{tin}[u]$. Gọi $\\mathit{tout}[u]$ là số lớn nhất được gán trong cây con của $u$.',
        },
        {
          type: 'p',
          text: 'Với cách đánh số này, cây con của $u$ trở thành một đoạn liên tiếp $[\\mathit{tin}[u], \\mathit{tout}[u]]$ trên mảng. Truy vấn tổng giá trị trong cây con của $u$, hay cộng $x$ vào mọi đỉnh trong cây con, trở thành truy vấn trên đoạn. Ta giải chúng bằng cây Fenwick (BIT) hoặc cây phân đoạn (segment tree). Mỗi lần cập nhật hay truy vấn trên hai cấu trúc này mất $O(\\log n)$, với $\\log n$ (logarit cơ số 2) chỉ khoảng 17 khi $n = 10^5$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'DFS từ gốc. Khi vào $u$, gán `tin[u] = ++timer_` và đặt giá trị $a[u]$ vào vị trí $\\mathit{tin}[u]$ của mảng phẳng.',
            'Sau khi duyệt hết các con của $u$, gán `tout[u] = timer_`.',
            'Truy vấn trên cây con của $u$ là truy vấn trên đoạn $[\\mathit{tin}[u], \\mathit{tout}[u]]$.',
            'Đổi giá trị của đỉnh $u$ là cập nhật điểm tại vị trí $\\mathit{tin}[u]$.',
          ],
        },
        {
          type: 'table',
          headers: ['Đỉnh', '$\\mathit{tin}$', '$\\mathit{tout}$', 'Đoạn cây con'],
          rows: [
            ['1 (gốc, con 2 và 3)', '1', '4', '$[1, 4]$'],
            ['2 (con 4)', '2', '3', '$[2, 3]$'],
            ['4 (lá)', '3', '3', '$[3, 3]$'],
            ['3 (lá)', '4', '4', '$[4, 4]$'],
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
          text: 'Đỉnh $u$ là tổ tiên của $v$ khi và chỉ khi $\\mathit{tin}[u] \\le \\mathit{tin}[v] \\le \\mathit{tout}[u]$. Phép kiểm tra này mất $O(1)$ và hay dùng trong các bài về cây.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Dễ nhầm chỉ số đỉnh với vị trí trên mảng phẳng. Cập nhật đỉnh $u$ phải cập nhật tại vị trí $\\mathit{tin}[u]$, không phải tại $u$. Tổng trên cây con cần `long long`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Euler tour và cây Fenwick cho truy vấn cây con',
      source: `// Input: n q, dòng a[1..n], n-1 dòng "u v" (cây, gốc 1), rồi q truy vấn:
// "1 u x": gán a[u] = x;  "2 u": in tổng giá trị trong cây con của u
#include <bits/stdc++.h>
using namespace std;

typedef long long ll;
const int N = 200005;
int n, q, timer_ = 0;
vector<int> adj[N];
int tin[N], tout[N];
ll a[N], bit[N];

void update(int i, ll val) { for (; i <= n; i += i & -i) bit[i] += val; }
ll query(int i) { ll s = 0; for (; i > 0; i -= i & -i) s += bit[i]; return s; }

void dfs(int u, int p) {
    tin[u] = ++timer_;                // vị trí của u trên mảng phẳng
    for (int v : adj[u]) if (v != p) dfs(v, u);
    tout[u] = timer_;                 // cây con của u là đoạn [tin, tout]
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> q;
    for (int i = 1; i <= n; i++) cin >> a[i];
    for (int i = 0; i < n - 1; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    dfs(1, 0);
    for (int u = 1; u <= n; u++) update(tin[u], a[u]);
    while (q--) {
        int t, u;
        cin >> t >> u;
        if (t == 1) {
            ll x; cin >> x;
            update(tin[u], x - a[u]);  // cập nhật tại tin[u], không phải u
            a[u] = x;
        } else {
            cout << query(tout[u]) - query(tin[u] - 1) << "\\n";
        }
    }
    return 0;
}
`,
      explain:
        'DFS mất $O(n)$, mỗi truy vấn mất $O(\\log n)$. Luôn đổi đỉnh $u$ sang vị trí $\\mathit{tin}[u]$ trước khi gọi `update` hay `query` của BIT.',
    },
  ],
};

export default content;
