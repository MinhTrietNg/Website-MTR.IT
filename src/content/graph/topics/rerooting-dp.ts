import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'rerooting-dp',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Nhiều bài hỏi một đại lượng **cho mọi đỉnh làm gốc**: tổng khoảng cách từ `v` tới mọi đỉnh, hay khoảng cách tới đỉnh xa nhất. Chạy DFS từ từng gốc mất `O(n²)`. Quy hoạch động đổi gốc (rerooting) làm trong `O(n)` bằng **hai lượt DFS**.',
        },
        {
          type: 'p',
          text: 'Lượt xuôi (con lên cha): cố định gốc 1, tính `down[u]` chỉ nhìn vào cây con của `u`. Lượt ngược (cha xuống con): khi đã có đáp án đầy đủ của `u`, suy ra đáp án của con `v` bằng cách "dời gốc" từ `u` sang `v` và chỉ sửa phần thay đổi.',
        },
        {
          type: 'p',
          text: 'Ví dụ tổng khoảng cách trên đường `1-2-3`: `ans[1] = 1 + 2 = 3`. Dời gốc sang 2: một đỉnh (đỉnh 2, 3 thuộc cây con của 2 có `sz = 2`) lại gần thêm 1, còn `n - sz = 1` đỉnh (đỉnh 1) xa thêm 1. Vậy `ans[2] = 3 - 2 + 1 = 2`. Công thức chung: `ans[v] = ans[u] - sz[v] + (n - sz[v])`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Lượt xuôi từ gốc 1: tính `sz[u]`, `down[u]` = tổng khoảng cách từ `u` tới các đỉnh trong cây con (`down[u] = Σ (down[c] + sz[c])`), và `h[u]` = độ cao cây con (`h[u] = max(h[c] + 1)`, lá có `h = 0`).',
            'Đặt `ans[1] = down[1]`, `up[1] = 0`. Ở đây `up[v]` là đường dài nhất từ `v` đi **ra ngoài** cây con của `v` (bước đầu tiên lên cha).',
            'Lượt ngược: với đỉnh `u` và các con `c[0..k-1]`, dựng `pre[i]` = max của `h[c[j]] + 1` với `j < i`, và `suf[i]` = max với `j ≥ i` (mảng rỗng tính là 0, ứng với chính `u`).',
            'Với con `v = c[i]`: `ans[v] = ans[u] - sz[v] + (n - sz[v])` và `up[v] = 1 + max(up[u], pre[i], suf[i+1])`. Nhờ prefix/suffix ta **loại trừ đúng con `v`** mà không phải duyệt lại các con khác.',
            'Đỉnh xa nhất của `v` cách nó `max(h[v], up[v])`.',
          ],
        },
        {
          type: 'table',
          headers: ['Đỉnh', 'sz', 'h', 'up', 'Tổng khoảng cách', 'Xa nhất'],
          rows: [
            ['1 (gốc)', '5', '2', '0', '5', '2'],
            ['2', '1', '0', '1 + max(0, h[3]+1, h[4]+1) = 3', '5 - 1 + 4 = 8', '3'],
            ['3', '1', '0', '1 + max(0, h[2]+1, h[4]+1) = 3', '5 - 1 + 4 = 8', '3'],
            ['4', '2', '1', '1 + max(0, h[2]+1, h[3]+1) = 2', '5 - 2 + 3 = 6', '2'],
            ['5', '1', '0', '1 + max(up[4], 0) = 3', '6 - 1 + 4 = 9', '3'],
          ],
        },
        {
          type: 'p',
          text: 'Bảng chạy tay cây có cạnh `1-2, 1-3, 1-4, 4-5`, gốc 1. Kiểm tra lại: từ đỉnh 5 các khoảng cách là 1, 2, 3, 3, tổng 9, xa nhất 3.',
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
          text: 'Lấy thứ tự duyệt bằng BFS/stack một lần, rồi chạy **ngược** thứ tự đó cho lượt xuôi và **xuôi** thứ tự đó cho lượt ngược. Cách này không dùng đệ quy nên không lo tràn stack khi cây là một đường dài. Với max, có thể thay prefix/suffix bằng lưu hai giá trị lớn nhất, nhưng prefix/suffix dùng được cho mọi phép gộp (kể cả phép không có nghịch đảo).',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Tổng khoảng cách có thể tới cỡ `n²/2`, phải dùng `long long`. Khi tính `up[v]` nhớ dùng giá trị **đã có của cha** (`up[u]`), nên lượt ngược phải đi từ gốc xuống. Đừng quên phần tử 0 trong max: đường có thể dừng ngay tại `u`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Tổng khoảng cách và đỉnh xa nhất cho mọi gốc',
      source: `// Input: n, tiếp theo n-1 dòng "u v" (cạnh của cây, đỉnh từ 1)
// Output: với mỗi đỉnh v: tổng khoảng cách tới mọi đỉnh và khoảng cách xa nhất
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<vector<int>> adj(n + 1);
    for (int i = 1; i < n; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    vector<int> par(n + 1, 0), order, sz(n + 1, 1), h(n + 1, 0), up(n + 1, 0);
    vector<long long> down(n + 1, 0), ans(n + 1, 0);
    order.push_back(1);
    for (int i = 0; i < (int)order.size(); i++) { // thứ tự BFS từ gốc 1
        int u = order[i];
        for (int v : adj[u])
            if (v != par[u]) { par[v] = u; order.push_back(v); }
    }
    for (int i = n - 1; i > 0; i--) { // lượt xuôi: con lên cha
        int v = order[i], u = par[v];
        sz[u] += sz[v];
        down[u] += down[v] + sz[v];
        h[u] = max(h[u], h[v] + 1);
    }
    ans[1] = down[1];
    for (int u : order) { // lượt ngược: cha xuống con
        vector<int> ch;
        for (int v : adj[u]) if (v != par[u]) ch.push_back(v);
        int k = ch.size();
        vector<int> pre(k + 1, 0), suf(k + 1, 0);
        for (int i = 0; i < k; i++) pre[i + 1] = max(pre[i], h[ch[i]] + 1);
        for (int i = k - 1; i >= 0; i--) suf[i] = max(suf[i + 1], h[ch[i]] + 1);
        for (int i = 0; i < k; i++) {
            int v = ch[i];
            ans[v] = ans[u] - sz[v] + (n - sz[v]); // dời gốc từ u sang v
            up[v] = 1 + max(up[u], max(pre[i], suf[i + 1])); // bỏ riêng con v
        }
    }
    for (int v = 1; v <= n; v++)
        cout << ans[v] << " " << max(h[v], up[v]) << "\\n";
    return 0;
}
`,
      explain:
        'Mỗi cạnh được xét hằng số lần nên độ phức tạp `O(n)` thời gian và bộ nhớ. Dùng thứ tự BFS thay cho đệ quy, và `long long` cho tổng khoảng cách.',
    },
  ],
};

export default content;
