import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'tree-basics',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Cây (tree)** là đồ thị vô hướng liên thông và không có chu trình. Cây `n` đỉnh luôn có đúng `n - 1` cạnh, và giữa hai đỉnh bất kỳ có **duy nhất** một đường đi.',
        },
        {
          type: 'p',
          text: 'Khi chọn một đỉnh làm **gốc (root)**, mỗi đỉnh khác có đúng một **cha (parent)**; các đỉnh không có con gọi là **lá (leaf)**. Ba đại lượng hay dùng: `par[u]` (cha), `d[u]` (độ sâu, gốc có độ sâu 0) và `sz[u]` (số đỉnh trong cây con gốc `u`). Hầu hết bài về cây bắt đầu bằng một lần DFS tính ba mảng này.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Đọc `n - 1` cạnh vào danh sách kề (vô hướng).',
            '`dfs(u, p)`: gán `par[u] = p`, `sz[u] = 1`.',
            'Với mỗi đỉnh kề `v != p`: gán `d[v] = d[u] + 1`, gọi `dfs(v, u)`, rồi `sz[u] += sz[v]`.',
            'Gọi `dfs(1, 0)`. Độ phức tạp `O(n)`.',
          ],
        },
        {
          type: 'table',
          headers: ['Tính chất', 'Giá trị / cách kiểm tra'],
          rows: [
            ['Số cạnh', '`n - 1`'],
            ['Kiểm tra đồ thị là cây', '`m == n - 1` và liên thông'],
            ['Lá (khi có gốc)', 'Đỉnh khác gốc có bậc 1'],
            ['Số đỉnh cây con của `u`', '`sz[u] = 1 + tổng sz[con]`'],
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
          text: 'Trên cây không cần mảng `visited`: truyền đỉnh cha `p` vào DFS và bỏ qua `v == p` là đủ. Cạnh `(u, par[u])` chia cây thành hai phần có `sz[u]` và `n - sz[u]` đỉnh.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Cây đường thẳng `10^5` đỉnh làm DFS đệ quy sâu `10^5` tầng; nếu trình chấm giới hạn stack nhỏ thì đổi sang BFS rồi tính `sz` theo thứ tự BFS ngược.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Tính cha, độ sâu và kích thước cây con',
      source: `// Input: n, tiếp theo n-1 dòng "u v" (cạnh của cây, gốc là 1)
// Output: với mỗi đỉnh in par, độ sâu d, kích thước cây con sz
#include <bits/stdc++.h>
using namespace std;

const int N = 200005;
int n;
vector<int> adj[N];
int par[N], d[N], sz[N];

void dfs(int u, int p) {
    par[u] = p;
    sz[u] = 1;
    for (int v : adj[u]) {
        if (v == p) continue;         // không quay về cha
        d[v] = d[u] + 1;
        dfs(v, u);
        sz[u] += sz[v];               // cộng kích thước cây con
    }
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n;
    for (int i = 0; i < n - 1; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    d[1] = 0;
    dfs(1, 0);
    for (int u = 1; u <= n; u++)
        cout << u << ": " << par[u] << " " << d[u] << " " << sz[u] << "\\n";
    return 0;
}
`,
      explain:
        'Mỗi đỉnh thăm một lần: `O(n)`. Truyền đỉnh cha thay cho mảng đánh dấu.',
    },
  ],
};

export default content;
