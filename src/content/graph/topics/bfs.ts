import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'bfs',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Tìm kiếm theo chiều rộng (Breadth-First Search, BFS) duyệt đồ thị theo từng lớp. Đầu tiên là đỉnh xuất phát, sau đó là mọi đỉnh cách nó 1 cạnh, rồi mọi đỉnh cách nó 2 cạnh, cứ thế tiếp tục.',
        },
        {
          type: 'p',
          text: 'Để giữ đúng thứ tự lớp, BFS dùng hàng đợi (queue), đỉnh nào vào trước thì được xét trước. Nhờ vậy, lần đầu chạm tới một đỉnh cũng là lúc đi theo đường ít cạnh nhất. Vì thế BFS giải được bài đường đi ngắn nhất trên đồ thị không trọng số.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Gán `dist[v] = -1` cho mọi đỉnh $v$, nghĩa là chưa thăm. Gán `dist[s] = 0` và đẩy đỉnh xuất phát $s$ vào hàng đợi.',
            'Lấy đỉnh $u$ ở đầu hàng đợi ra.',
            'Với mỗi đỉnh kề $v$ của $u$ mà `dist[v] == -1`, gán `dist[v] = dist[u] + 1` và `par[v] = u`, rồi đẩy $v$ vào hàng đợi.',
            'Lặp lại bước 2 và bước 3 cho tới khi hàng đợi rỗng. Độ phức tạp là $O(n + m)$, với $n$ là số đỉnh, $m$ là số cạnh.',
          ],
        },
        {
          type: 'table',
          headers: ['Tiêu chí', 'BFS', 'DFS'],
          rows: [
            ['Cấu trúc dữ liệu', 'Hàng đợi (queue)', 'Ngăn xếp (stack) hoặc đệ quy'],
            ['Thứ tự thăm', 'Theo lớp, gần trước xa sau', 'Đi sâu hết một nhánh rồi quay lui'],
            ['Đường ngắn nhất (không trọng số)', 'Có', 'Không'],
            ['Ứng dụng thường gặp', 'Khoảng cách, loang theo bước', 'Thành phần liên thông, cầu, khớp, sắp xếp tô-pô'],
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
          text: 'Mảng `dist` khởi tạo bằng `-1` dùng luôn làm dấu đã thăm, không cần thêm mảng `visited`. Muốn in đường đi thì lưu thêm $\\mathit{par}[v]$ là đỉnh đứng ngay trước $v$, rồi truy ngược từ đích.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Đánh dấu đỉnh **ngay khi đẩy vào hàng đợi**, không đợi tới lúc lấy ra. Nếu đợi, một đỉnh có thể vào hàng đợi nhiều lần và chương trình chạy chậm hẳn. Nhớ xét trường hợp không tới được đích, khi đó khoảng cách vẫn là `-1`.',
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
        'Mỗi đỉnh tới được vào hàng đợi đúng một lần, mỗi cạnh được xét tối đa hai lần, nên độ phức tạp là $O(n + m)$. Mảng `dist` vừa lưu khoảng cách, vừa làm dấu đã thăm: ô bằng `-1` ứng với đỉnh chưa thăm.',
    },
  ],
};

export default content;
