import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'tree-basics',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Cây (tree)** là đồ thị vô hướng liên thông và không có chu trình. Cây $n$ đỉnh luôn có đúng $n - 1$ cạnh, và giữa hai đỉnh bất kỳ có duy nhất một đường đi.',
        },
        {
          type: 'p',
          text: 'Khi chọn một đỉnh làm gốc, các đỉnh của cây có quan hệ cha con:',
        },
        {
          type: 'list',
          items: [
            '**Gốc (root)**: đỉnh được chọn, không có cha.',
            '**Cha (parent)**: mỗi đỉnh khác gốc có đúng một cha.',
            '**Lá (leaf)**: đỉnh không có con.',
          ],
        },
        {
          type: 'p',
          text: 'Ba đại lượng hay dùng là $\\mathit{par}[u]$ (cha của $u$), $d[u]$ (độ sâu của $u$, gốc có độ sâu 0) và $\\mathit{sz}[u]$ (số đỉnh trong cây con gốc $u$). Hầu hết bài về cây bắt đầu bằng một lần DFS tính ba mảng này.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Đọc $n - 1$ cạnh vào danh sách kề, mỗi cạnh thêm theo cả hai chiều.',
            'Hàm `dfs(u, p)`: gán `par[u] = p` và `sz[u] = 1`.',
            'Với mỗi đỉnh kề $v \\ne p$: gán `d[v] = d[u] + 1`, gọi `dfs(v, u)`, rồi cộng `sz[u] += sz[v]`.',
            'Gọi `dfs(1, 0)`. Độ phức tạp là $O(n)$.',
          ],
        },
        {
          type: 'table',
          headers: ['Tính chất', 'Giá trị, cách kiểm tra'],
          rows: [
            ['Số cạnh', '$n - 1$'],
            ['Đồ thị $n$ đỉnh, $m$ cạnh là cây', '$m = n - 1$ và đồ thị liên thông'],
            ['Lá (khi có gốc)', 'Đỉnh khác gốc có bậc 1'],
            ['Số đỉnh cây con gốc $u$', '$\\mathit{sz}[u]$ bằng 1 cộng tổng $\\mathit{sz}[v]$ trên mọi con $v$ của $u$'],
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
          text: 'Trên cây không cần mảng `visited`: chỉ cần truyền đỉnh cha $p$ vào DFS và bỏ qua đỉnh kề $v = p$. Cạnh $(u, \\mathit{par}[u])$ chia cây thành hai phần, có $\\mathit{sz}[u]$ và $n - \\mathit{sz}[u]$ đỉnh.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Cây dạng đường thẳng $10^5$ đỉnh làm DFS đệ quy sâu $10^5$ tầng. Nếu trình chấm giới hạn stack nhỏ, đổi sang BFS rồi tính $\\mathit{sz}$ theo thứ tự BFS ngược.',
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
        'Mỗi đỉnh được thăm một lần nên độ phức tạp là $O(n)$. Hàm `dfs` nhận đỉnh cha làm tham số, nên không cần mảng đánh dấu.',
    },
  ],
};

export default content;
