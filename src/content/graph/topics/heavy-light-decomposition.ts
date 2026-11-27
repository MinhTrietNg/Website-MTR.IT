import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'heavy-light-decomposition',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán: cây `n` đỉnh, mỗi đỉnh có một giá trị. Cần làm nhiều lần hai việc: **sửa giá trị một đỉnh** và **tính tổng (hoặc max) trên đường đi từ `u` tới `v`**. Đi từng đỉnh mất `O(n)` mỗi truy vấn, quá chậm.',
        },
        {
          type: 'p',
          text: 'Phân rã nặng nhẹ (Heavy-Light Decomposition, HLD) cắt cây thành các **chuỗi nặng**. Ở mỗi đỉnh, con có cây con lớn nhất là **con nặng**, cạnh tới nó là cạnh nặng; các cạnh còn lại là cạnh nhẹ. Đi theo cạnh nhẹ xuống dưới thì kích thước cây con giảm ít nhất một nửa, nên mọi đường từ gốc xuống đi qua tối đa `log n` cạnh nhẹ, tức là cắt ngang tối đa `O(log n)` chuỗi.',
        },
        {
          type: 'p',
          text: 'Ví dụ: gốc 1 có con 2 (cây con 3 đỉnh: 2, 4, 5) và con 3 (1 đỉnh). Con nặng của 1 là 2, của 2 là 4. Chuỗi nặng: `1 → 2 → 4`, còn `3` và `5` là hai chuỗi một đỉnh. Đánh số DFS đi con nặng trước: pos(1)=0, pos(2)=1, pos(4)=2, pos(5)=3, pos(3)=4. Chuỗi `1-2-4` thành đoạn liên tiếp `[0, 2]` trên segment tree.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'DFS lần 1: tính `par`, `dep`, `sz` và `heavy[u]` là con có `sz` lớn nhất.',
            'DFS lần 2: gán `head[u]` là đỉnh đầu chuỗi chứa `u`, `pos[u]` là số thứ tự. Luôn đi vào `heavy[u]` **trước** (cùng `head`), các con nhẹ mở chuỗi mới với `head[v] = v`.',
            'Dựng segment tree trên mảng giá trị theo thứ tự `pos`. Sửa đỉnh `u` là sửa điểm tại `pos[u]`.',
            'Truy vấn đường `u–v`: khi `head[u] != head[v]`, chọn đỉnh có `head` sâu hơn (giả sử `u`), lấy đoạn `[pos[head[u]], pos[u]]`, rồi nhảy `u = par[head[u]]`.',
            'Khi hai đỉnh cùng chuỗi, lấy thêm đoạn giữa `pos` của chúng. Mỗi truy vấn đường gồm `O(log n)` đoạn, mỗi đoạn `O(log n)`, tổng `O(log² n)`.',
          ],
        },
        {
          type: 'table',
          headers: ['Bước', 'u', 'v', 'Đoạn lấy', 'Ghi chú'],
          rows: [
            ['1', '5', '3', '[pos 5, pos 5] = [3, 3]', 'head(5)=5 có độ sâu 2, sâu hơn head(3)=3 có độ sâu 1, nên xử lý 5 rồi nhảy u = par(5) = 2'],
            ['2', '2', '3', '[pos 3, pos 3] = [4, 4]', 'head(2)=1 nông hơn head(3)=3, nên xử lý 3, nhảy tới par(3) = 1'],
            ['3', '2', '1', '[pos 1, pos 2] = [0, 1]', 'Cùng chuỗi head = 1, lấy đoạn cuối và dừng'],
          ],
        },
        {
          type: 'p',
          text: 'Bảng trên chạy tay truy vấn đường `5–3` trên cây ví dụ: ba đoạn `{5}`, `{3}`, `{1, 2}` ghép lại đúng bằng đường `5 → 2 → 1 → 3`.',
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
          text: 'Vì DFS đi con nặng trước nên cây con của `u` vẫn là đoạn `[pos[u], pos[u] + sz[u] - 1]`. Một cách đánh số dùng được cho cả truy vấn đường đi lẫn truy vấn cây con. Nếu giá trị nằm trên **cạnh**, gán giá trị cạnh `(par[v], v)` cho đỉnh `v` và bỏ đỉnh LCA ở đoạn cuối: lấy `[pos[u] + 1, pos[v]]`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'So sánh `dep[head[u]]` chứ **không phải** `dep[u]` khi chọn đỉnh để nhảy, nếu không sẽ nhảy quá LCA. Với `n` cỡ `2·10^5` và cây dạng đường thẳng, DFS đệ quy có thể tràn stack trên một số máy chấm: khi đó viết DFS bằng stack hoặc thứ tự BFS (code mẫu bên dưới làm theo cách này).',
        },
      ],
    },
  ],
  code: [
    {
      title: 'HLD: sửa đỉnh và tính tổng trên đường đi',
      source: `// Input: n q; a[1..n]; n-1 cạnh "u v"; q truy vấn:
// "1 u x" gán a[u] = x, "2 u v" in tổng giá trị trên đường u-v
#include <bits/stdc++.h>
using namespace std;

const int N = 200005;
int n, q, cur = 0;
vector<int> adj[N];
int par[N], dep[N], sz[N], heavy[N], head[N], pos[N];
long long a[N], seg[2 * N];

void build() { // không đệ quy: an toàn với cây đường thẳng n ~ 2·10^5
    vector<int> order;                 // thứ tự BFS từ gốc 1
    order.push_back(1); par[1] = 0; dep[1] = 0;
    for (int i = 0; i < (int)order.size(); i++) {
        int u = order[i];
        for (int v : adj[u]) if (v != par[u]) {
            par[v] = u; dep[v] = dep[u] + 1; order.push_back(v);
        }
    }
    for (int i = n - 1; i >= 0; i--) { // duyệt ngược: con xong trước cha
        int u = order[i];
        sz[u] = 1; heavy[u] = 0;
        for (int v : adj[u]) if (v != par[u]) {
            sz[u] += sz[v];
            if (heavy[u] == 0 || sz[v] > sz[heavy[u]]) heavy[u] = v;
        }
    }
    vector<int> st = {1};              // mỗi phần tử là đầu một chuỗi nặng
    while (!st.empty()) {
        int h = st.back(); st.pop_back();
        for (int u = h; u; u = heavy[u]) { // đi hết chuỗi: pos liên tiếp
            head[u] = h; pos[u] = cur++;
            for (int v : adj[u])
                if (v != par[u] && v != heavy[u]) st.push_back(v); // chuỗi mới
        }
    }
}

void update(int i, long long x) { // segment tree dạng mảng, sửa điểm
    for (seg[i += n] = x; i > 1; i >>= 1) seg[i >> 1] = seg[i] + seg[i ^ 1];
}

long long query(int l, int r) { // tổng trên đoạn [l, r]
    long long s = 0;
    for (l += n, r += n + 1; l < r; l >>= 1, r >>= 1) {
        if (l & 1) s += seg[l++];
        if (r & 1) s += seg[--r];
    }
    return s;
}

long long pathSum(int u, int v) {
    long long s = 0;
    while (head[u] != head[v]) {
        if (dep[head[u]] < dep[head[v]]) swap(u, v); // so sánh độ sâu của head
        s += query(pos[head[u]], pos[u]);
        u = par[head[u]];
    }
    if (dep[u] > dep[v]) swap(u, v);
    return s + query(pos[u], pos[v]); // đoạn cuối trên cùng một chuỗi
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> q;
    for (int i = 1; i <= n; i++) cin >> a[i];
    for (int i = 1; i < n; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    build();
    for (int i = 1; i <= n; i++) seg[pos[i] + n] = a[i]; // dựng cây O(n)
    for (int i = n - 1; i >= 1; i--) seg[i] = seg[2 * i] + seg[2 * i + 1];
    while (q--) {
        int t, u;
        long long x;
        cin >> t >> u >> x;
        if (t == 1) update(pos[u], x);
        else cout << pathSum(u, (int)x) << "\\n";
    }
    return 0;
}
`,
      explain:
        'Dựng mất `O(n)`: BFS lấy thứ tự, duyệt ngược để tính `sz` và con nặng, rồi dùng stack tường minh đi hết từng chuỗi nặng nên mỗi chuỗi là một đoạn `pos` liên tiếp; segment tree dựng thẳng từ lá lên (gọi `update` từng phần tử sẽ mất `O(n log n)`). Mỗi truy vấn đường đi `O(log² n)`, sửa điểm `O(log n)`. Không có đệ quy nên không lo tràn stack khi cây là đường thẳng.',
    },
  ],
};

export default content;
