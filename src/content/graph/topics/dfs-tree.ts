import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'dfs-tree',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Khi chạy DFS, mỗi lần đi từ đỉnh $u$ sang một đỉnh chưa thăm $v$, ta được một **cạnh cây (tree edge)**. Các cạnh cây tạo thành cây DFS. Mọi cạnh còn lại của đồ thị được phân loại theo quan hệ giữa hai đầu mút của nó trong cây này.',
        },
        {
          type: 'p',
          text: 'Trên đồ thị vô hướng, mọi cạnh không thuộc cây đều là **cạnh ngược (back edge)**, tức cạnh nối một đỉnh với một tổ tiên của nó. Không có cạnh ngang nối hai nhánh khác nhau. Tính chất này là nền tảng của các thuật toán tìm cầu, khớp và chu trình.',
        },
        {
          type: 'p',
          text: 'Để phân loại cạnh, ta ghi thời điểm vào $\\mathit{tin}[u]$ và thời điểm ra $\\mathit{tout}[u]$ của mỗi đỉnh. Mảng `color` ghi trạng thái của đỉnh: 0 là chưa thăm, 1 (màu xám) là đang mở, tức đã vào nhưng chưa ra, 2 là đã xong.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'table',
          headers: ['Loại cạnh $u \\to v$', 'Ý nghĩa', 'Nhận biết khi xét cạnh'],
          rows: [
            ['Cạnh cây', '$v$ được thăm lần đầu từ $u$', '$v$ chưa thăm'],
            ['Cạnh ngược', '$v$ là tổ tiên của $u$', '$v$ đang mở (xám)'],
            ['Cạnh xuôi', '$v$ là hậu duệ, không phải con trực tiếp', '$v$ đã xong và $\\mathit{tin}[u] < \\mathit{tin}[v]$'],
            ['Cạnh ngang', '$u$, $v$ ở hai nhánh khác nhau', '$v$ đã xong và $\\mathit{tin}[v] < \\mathit{tin}[u]$'],
          ],
        },
        {
          type: 'steps',
          items: [
            'Khi vào đỉnh $u$: gán `color[u] = 1` và ghi thời điểm vào $\\mathit{tin}[u]$.',
            'Với mỗi cạnh $u \\to v$, phân loại theo bảng trên.',
            'Khi rời $u$: gán `color[u] = 2` và ghi thời điểm ra $\\mathit{tout}[u]$. Độ phức tạp là $O(n + m)$, với $n$ là số đỉnh, $m$ là số cạnh.',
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
          text: 'Cạnh xuôi và cạnh ngang chỉ xuất hiện trên đồ thị có hướng. Đồ thị có chu trình khi và chỉ khi DFS gặp ít nhất một cạnh ngược.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Trên đồ thị vô hướng, cạnh đi ngược về cha trông cũng như cạnh ngược, nên phải bỏ qua cạnh vừa đi xuống. Cây DFS phụ thuộc thứ tự các đỉnh trong `adj`, nên cùng một đồ thị có thể cho kết quả phân loại khác nhau khi thứ tự duyệt khác nhau.',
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
        'Chương trình chạy một lần DFS nên độ phức tạp là $O(n + m)$. Số cạnh ngược khác 0 nghĩa là đồ thị có chu trình.',
    },
  ],
};

export default content;
