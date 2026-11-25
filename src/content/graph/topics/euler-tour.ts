import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'euler-tour',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Euler tour trên cây** (còn gọi là trải phẳng cây) ghi lại thứ tự DFS vào một mảng. Đánh số `tin[u]` khi vào `u`, `tout[u]` là số lớn nhất được gán trong cây con của `u`.',
        },
        {
          type: 'p',
          text: 'Điều kỳ diệu: cây con của `u` trở thành **một đoạn liên tiếp** `[tin[u], tout[u]]` trên mảng. Nhờ vậy, các truy vấn "tổng giá trị trong cây con của `u`" hay "cộng `x` vào mọi đỉnh trong cây con" biến thành truy vấn đoạn, giải bằng Fenwick tree (BIT) hoặc segment tree.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'DFS từ gốc: khi vào `u`, gán `tin[u] = ++timer` và đặt giá trị `a[u]` vào vị trí `tin[u]`.',
            'Sau khi duyệt hết con, gán `tout[u] = timer`.',
            'Truy vấn cây con của `u` = truy vấn đoạn `[tin[u], tout[u]]`.',
            'Đổi giá trị đỉnh `u` = cập nhật điểm tại `tin[u]`. Mỗi thao tác `O(log n)` với BIT.',
          ],
        },
        {
          type: 'table',
          headers: ['Đỉnh', '`tin`', '`tout`', 'Đoạn cây con'],
          rows: [
            ['1 (gốc, con 2 và 3)', '1', '4', '[1, 4]'],
            ['2 (con 4)', '2', '3', '[2, 3]'],
            ['4 (lá)', '3', '3', '[3, 3]'],
            ['3 (lá)', '4', '4', '[4, 4]'],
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
          text: '`u` là tổ tiên của `v` khi và chỉ khi `tin[u] <= tin[v] <= tout[u]`. Kiểm tra này `O(1)` và rất hay dùng.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Nhầm giữa chỉ số đỉnh và vị trí trên mảng: cập nhật đỉnh `u` phải cập nhật tại `tin[u]`, không phải tại `u`. Tổng cây con dùng `long long`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Euler tour + Fenwick tree cho truy vấn cây con',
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
        'DFS `O(n)`, mỗi truy vấn `O(log n)`. Luôn đổi đỉnh `u` sang vị trí `tin[u]` trước khi đụng tới BIT.',
    },
  ],
};

export default content;
