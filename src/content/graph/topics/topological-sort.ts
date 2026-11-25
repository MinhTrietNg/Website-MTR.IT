import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'topological-sort',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Sắp xếp topo (topological sort) xếp các đỉnh của đồ thị có hướng thành một hàng sao cho mọi cạnh `u -> v` đều có `u` đứng trước `v`. Ví dụ: sắp thứ tự học các môn khi có môn tiên quyết.',
        },
        {
          type: 'p',
          text: 'Chỉ làm được khi đồ thị **không có chu trình** (DAG). Thuật toán Kahn: đỉnh có bán bậc vào (in-degree) bằng 0 thì không phụ thuộc ai, đưa ra trước; xóa nó đi làm giảm bậc vào của các đỉnh kề, lại xuất hiện đỉnh bậc 0 mới. Cách khác là DFS: đỉnh nào **rời DFS sau cùng** thì đứng đầu.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Tính `deg[v]` = số cạnh đi vào `v`.',
            'Đẩy mọi đỉnh có `deg[v] == 0` vào queue.',
            'Lấy `u` khỏi queue, thêm vào kết quả. Với mỗi cạnh `u -> v`, giảm `deg[v]`; nếu về 0 thì đẩy `v` vào queue.',
            'Nếu kết quả có ít hơn `n` đỉnh thì đồ thị có chu trình. Độ phức tạp `O(V + E)`.',
          ],
        },
        {
          type: 'table',
          headers: ['Cách làm', 'Ưu điểm', 'Lưu ý'],
          rows: [
            ['Kahn (BFS)', 'Phát hiện chu trình ngay, không đệ quy', 'Dùng `priority_queue` để ra thứ tự topo nhỏ nhất theo từ điển'],
            ['DFS', 'Code ngắn, tận dụng DFS sẵn có', 'Đảo ngược thứ tự rời đỉnh; cần ba màu để bắt chu trình'],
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
          text: 'Thứ tự topo là nền tảng cho quy hoạch động trên DAG: duyệt đỉnh theo thứ tự topo thì khi xét `v`, mọi đỉnh đi vào `v` đã được tính xong.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên kiểm tra chu trình: nếu số đỉnh lấy ra nhỏ hơn `n` phải in "không thể" theo đề. Đề yêu cầu thứ tự nhỏ nhất theo từ điển thì `queue` thường không đủ, phải đổi sang min-heap.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Sắp xếp topo bằng thuật toán Kahn',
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
        'Mỗi đỉnh vào queue một lần, mỗi cạnh xét một lần: `O(V + E)`. Luôn kiểm tra `order.size() < n` để phát hiện chu trình.',
    },
  ],
};

export default content;
