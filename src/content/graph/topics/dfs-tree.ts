import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'dfs-tree',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Khi chạy DFS, mỗi lần đi từ `u` sang đỉnh chưa thăm `v` ta có một **cạnh cây (tree edge)**. Các cạnh cây tạo thành **cây DFS**. Mọi cạnh còn lại của đồ thị được phân loại theo quan hệ giữa hai đầu mút trong cây này.',
        },
        {
          type: 'p',
          text: 'Điều quan trọng nhất: trên đồ thị **vô hướng**, mọi cạnh không thuộc cây đều là **cạnh ngược (back edge)** nối một đỉnh với tổ tiên của nó; không có cạnh "ngang" giữa hai nhánh. Tính chất này là nền tảng của thuật toán tìm cầu, khớp và chu trình. Dùng `tin`/`tout` để phân loại cạnh.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'table',
          headers: ['Loại cạnh u -> v', 'Ý nghĩa', 'Nhận biết khi xét cạnh'],
          rows: [
            ['Cạnh cây', '`v` được thăm lần đầu từ `u`', '`v` chưa thăm'],
            ['Cạnh ngược', '`v` là tổ tiên của `u`', '`v` đang mở (xám)'],
            ['Cạnh xuôi', '`v` là hậu duệ (không phải con trực tiếp)', '`v` đã xong và `tin[u] < tin[v]`'],
            ['Cạnh ngang', 'Hai nhánh khác nhau', '`v` đã xong và `tin[v] < tin[u]`'],
          ],
        },
        {
          type: 'steps',
          items: [
            'DFS, gán `tin[u]` khi vào và `color[u] = 1`.',
            'Với mỗi cạnh `u -> v`, phân loại theo bảng trên.',
            'Khi rời `u`, gán `tout[u]` và `color[u] = 2`. Độ phức tạp `O(V + E)`.',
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
          text: 'Cạnh xuôi và cạnh ngang chỉ xuất hiện trên đồ thị **có hướng**. Đồ thị có chu trình khi và chỉ khi DFS gặp ít nhất một cạnh ngược.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Trên đồ thị vô hướng, cạnh đi ngược về cha cũng trông như cạnh ngược; phải bỏ qua cạnh vừa đi xuống. Cây DFS phụ thuộc thứ tự duyệt `adj`, nên đáp án phân loại có thể khác nhau giữa các lần chạy.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Phân loại cạnh trên đồ thị có hướng',
      source: `// Input: n m, tiếp theo m dòng "u v" (cạnh có hướng u -> v, đỉnh từ 1)
// Output: số cạnh cây, cạnh ngược, cạnh xuôi, cạnh ngang
#include <bits/stdc++.h>
using namespace std;

const int N = 200005;
int n, m, timer_ = 0;
vector<int> adj[N];
int tin[N], tout[N], color[N];
int treeE = 0, backE = 0, fwdE = 0, crossE = 0;

void dfs(int u) {
    color[u] = 1;
    tin[u] = ++timer_;
    for (int v : adj[u]) {
        if (color[v] == 0) { treeE++; dfs(v); }   // cạnh cây
        else if (color[v] == 1) backE++;          // v là tổ tiên đang mở
        else if (tin[u] < tin[v]) fwdE++;         // v là hậu duệ đã xong
        else crossE++;                            // v ở nhánh khác
    }
    color[u] = 2;
    tout[u] = ++timer_;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> m;
    for (int i = 0; i < m; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
    }
    for (int u = 1; u <= n; u++)
        if (color[u] == 0) dfs(u);
    cout << treeE << " " << backE << " " << fwdE << " " << crossE << "\\n";
    return 0;
}
`,
      explain:
        'Một lần DFS nên độ phức tạp `O(V + E)`. Số cạnh ngược khác 0 nghĩa là đồ thị có chu trình.',
    },
  ],
};

export default content;
