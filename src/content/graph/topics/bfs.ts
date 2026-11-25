import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'bfs',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Tìm kiếm theo chiều rộng (Breadth-First Search, BFS) duyệt đồ thị **theo từng lớp**: trước hết thăm đỉnh xuất phát, rồi mọi đỉnh cách nó 1 cạnh, rồi mọi đỉnh cách 2 cạnh, và cứ thế.',
        },
        {
          type: 'p',
          text: 'Để giữ đúng thứ tự lớp, BFS dùng hàng đợi (queue): đỉnh nào vào trước được xét trước. Nhờ vậy, lần đầu tiên chạm tới một đỉnh cũng là lúc đi theo đường **ít cạnh nhất**. Đây là lý do BFS giải bài đường đi ngắn nhất trên đồ thị không trọng số.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Gán `dist[v] = -1` cho mọi đỉnh (chưa thăm). Gán `dist[s] = 0` và đẩy `s` vào queue.',
            'Lấy đỉnh `u` ở đầu queue ra.',
            'Với mỗi đỉnh kề `v` của `u` mà `dist[v] == -1`: gán `dist[v] = dist[u] + 1`, `par[v] = u` rồi đẩy `v` vào queue.',
            'Lặp lại bước 2–3 đến khi queue rỗng. Độ phức tạp `O(V + E)`.',
          ],
        },
        {
          type: 'table',
          headers: ['Tiêu chí', 'BFS', 'DFS'],
          rows: [
            ['Cấu trúc dữ liệu', 'Hàng đợi (queue)', 'Ngăn xếp (stack) / đệ quy'],
            ['Thứ tự thăm', 'Theo lớp, gần trước xa sau', 'Đi sâu hết một nhánh rồi quay lui'],
            ['Đường ngắn nhất (không trọng số)', 'Có', 'Không'],
            ['Ứng dụng điển hình', 'Khoảng cách, loang theo bước', 'Thành phần liên thông, cầu, khớp, topo'],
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
          text: 'Dùng luôn mảng `dist` khởi tạo `-1` làm mảng đánh dấu, không cần thêm mảng `visited`. Muốn in đường đi thì lưu `par[v]` và truy ngược từ đích.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Phải đánh dấu đỉnh **ngay khi đẩy vào queue**, không đợi lúc lấy ra; nếu không, một đỉnh có thể vào queue nhiều lần và chương trình chạy chậm hẳn. Nhớ xét trường hợp không tới được đích (`dist = -1`).',
        },
      ],
    },
  ],
  code: [
    {
      title: 'BFS tìm khoảng cách ngắn nhất từ đỉnh s',
      source: `// Input: n m s, tiếp theo m dòng "u v" (cạnh vô hướng, đỉnh từ 1)
// Output: dist[1..n], -1 nếu không tới được
#include <bits/stdc++.h>
using namespace std;

const int N = 200005;
int n, m, s;
vector<int> adj[N];
int dist[N], par[N];

void bfs(int s) {
    fill(dist, dist + n + 1, -1);
    queue<int> q;
    dist[s] = 0;
    q.push(s);
    while (!q.empty()) {
        int u = q.front(); q.pop();
        for (int v : adj[u]) {
            if (dist[v] != -1) continue;
            dist[v] = dist[u] + 1; // đánh dấu ngay khi đẩy vào queue
            par[v] = u;
            q.push(v);
        }
    }
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> m >> s;
    for (int i = 0; i < m; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    bfs(s);
    for (int v = 1; v <= n; v++) cout << dist[v] << " \\n"[v == n];
    return 0;
}
`,
      explain:
        'Mỗi đỉnh vào queue đúng một lần, mỗi cạnh được xét tối đa hai lần nên độ phức tạp `O(V + E)`. Mảng `dist = -1` vừa là khoảng cách vừa là dấu đã thăm.',
    },
  ],
};

export default content;
