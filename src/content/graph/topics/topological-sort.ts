import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'topological-sort',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Sắp xếp tô-pô** (topological sort) xếp các đỉnh của đồ thị có hướng thành một hàng sao cho với mọi cạnh $u \\to v$, đỉnh $u$ đứng trước đỉnh $v$. Ví dụ: xếp thứ tự học các môn khi có môn tiên quyết.',
        },
        {
          type: 'p',
          text: 'Sắp xếp tô-pô chỉ làm được khi đồ thị không có chu trình. Đồ thị có hướng không chu trình gọi là DAG (Directed Acyclic Graph).',
        },
        {
          type: 'p',
          text: 'Thuật toán Kahn dựa trên **bán bậc vào** (in-degree) của một đỉnh, tức số cạnh đi vào đỉnh đó. Đỉnh có bán bậc vào bằng 0 không phụ thuộc đỉnh nào, nên được đưa ra trước. Xóa đỉnh đó khỏi đồ thị thì bán bậc vào của các đỉnh kề giảm đi, và lại có đỉnh mới với bán bậc vào bằng 0.',
        },
        {
          type: 'p',
          text: 'Cách khác là dùng DFS: đỉnh rời DFS càng muộn thì càng đứng đầu. Xếp các đỉnh theo thứ tự rời DFS rồi đảo ngược, ta được một thứ tự tô-pô.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Với mọi đỉnh $v$, tính $\\mathit{deg}[v]$ là số cạnh đi vào $v$.',
            'Đẩy mọi đỉnh $v$ có $\\mathit{deg}[v] = 0$ vào hàng đợi.',
            'Lấy đỉnh $u$ ra khỏi hàng đợi và thêm vào kết quả. Với mỗi cạnh $u \\to v$, giảm $\\mathit{deg}[v]$ đi 1; nếu $\\mathit{deg}[v]$ về 0 thì đẩy $v$ vào hàng đợi.',
            'Lặp đến khi hàng đợi rỗng. Nếu kết quả có ít hơn $n$ đỉnh thì đồ thị có chu trình.',
          ],
        },
        {
          type: 'p',
          text: 'Với $n$ đỉnh và $m$ cạnh, độ phức tạp là $O(n + m)$.',
        },
        {
          type: 'table',
          headers: ['Cách làm', 'Ưu điểm', 'Lưu ý'],
          rows: [
            ['Kahn (BFS)', 'Phát hiện chu trình ngay, không đệ quy', 'Thay hàng đợi bằng `priority_queue` để được thứ tự tô-pô nhỏ nhất theo thứ tự từ điển'],
            ['DFS', 'Code ngắn, tận dụng DFS sẵn có', 'Đảo ngược thứ tự rời đỉnh; cần tô ba màu để phát hiện chu trình'],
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
          text: 'Quy hoạch động trên DAG dựa vào thứ tự tô-pô. Duyệt đỉnh theo thứ tự này thì khi xét $v$, mọi đỉnh có cạnh đi vào $v$ đã được tính xong.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Hay quên kiểm tra chu trình. Nếu số đỉnh lấy ra ít hơn $n$ thì phải in thông báo không có lời giải theo đúng đề, ví dụ `IMPOSSIBLE`. Đề yêu cầu thứ tự nhỏ nhất theo từ điển thì `queue` không bảo đảm điều đó, phải đổi sang min-heap.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Sắp xếp tô-pô bằng thuật toán Kahn',
      source: `// Input: n m, tiếp theo m dòng "u v" (cạnh có hướng u -> v, đỉnh từ 1)
// Output: một thứ tự topo, hoặc IMPOSSIBLE nếu có chu trình
#include <bits/stdc++.h>
using namespace std;

const int N = 200005;
int n, m;
vector<int> adj[N];
int deg[N];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> m;
    for (int i = 0; i < m; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        deg[v]++;                    // bán bậc vào của v
    }
    queue<int> q;
    for (int v = 1; v <= n; v++)
        if (deg[v] == 0) q.push(v);
    vector<int> order;
    while (!q.empty()) {
        int u = q.front(); q.pop();
        order.push_back(u);
        for (int v : adj[u])
            if (--deg[v] == 0) q.push(v); // v hết phụ thuộc
    }
    if ((int)order.size() < n) {
        cout << "IMPOSSIBLE\\n";       // còn đỉnh kẹt trong chu trình
        return 0;
    }
    for (int i = 0; i < n; i++) cout << order[i] << " \\n"[i == n - 1];
    return 0;
}
`,
      explain:
        'Mỗi đỉnh vào hàng đợi một lần và mỗi cạnh được xét một lần, nên độ phức tạp là $O(n + m)$. Luôn kiểm tra `order.size() < n` để phát hiện chu trình.',
    },
  ],
};

export default content;
