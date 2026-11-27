import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'connected-components',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Một **thành phần liên thông (connected component)** của đồ thị vô hướng là nhóm đỉnh lớn nhất mà giữa hai đỉnh bất kỳ luôn có đường đi. Đề thường hỏi có bao nhiêu nhóm, nhóm lớn nhất có mấy đỉnh, hai đỉnh cho trước có cùng nhóm không.',
        },
        {
          type: 'p',
          text: 'Ta xét lần lượt từng đỉnh. Gặp đỉnh chưa thăm thì đó là một nhóm mới. Chạy DFS hoặc BFS từ đỉnh đó và gán cùng một mã nhóm cho mọi đỉnh gặp được. Nếu cạnh được thêm dần theo thời gian thì dùng DSU tiện hơn.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Khởi tạo `comp[v] = 0` cho mọi đỉnh $v$ và `cnt = 0`.',
            'Xét $v$ từ 1 đến $n$. Nếu `comp[v] == 0` thì tăng `cnt` và chạy BFS hoặc DFS từ $v$.',
            'Trong lần duyệt đó, mỗi đỉnh $u$ gặp được nhận `comp[u] = cnt`, đồng thời `sz[cnt]` tăng thêm 1.',
            'Cuối cùng, `cnt` là số thành phần. Hai đỉnh $u$, $v$ cùng nhóm khi và chỉ khi `comp[u] == comp[v]`. Độ phức tạp là $O(n + m)$, với $n$ là số đỉnh, $m$ là số cạnh.',
          ],
        },
        {
          type: 'table',
          headers: ['Cách làm', 'Khi nào dùng'],
          rows: [
            ['BFS hoặc DFS', 'Đồ thị cho sẵn, cần mã nhóm và kích thước'],
            ['DSU', 'Cạnh thêm dần, xen kẽ với truy vấn hỏi hai đỉnh có cùng nhóm không'],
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
          text: 'Số cạnh ít nhất cần thêm để đồ thị liên thông là $\\mathit{cnt} - 1$. Dùng BFS thay cho DFS đệ quy để không lo tràn stack.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Đỉnh cô lập (không có cạnh nào) vẫn là một thành phần, đừng bỏ sót. Với đồ thị có hướng, khái niệm tương ứng là thành phần liên thông mạnh, và cách làm này không dùng được.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đếm thành phần liên thông bằng BFS',
      source: `// Input: n m, tiếp theo m dòng "u v" (cạnh vô hướng, đỉnh từ 1)
// Output: số thành phần và kích thước thành phần lớn nhất
#include <bits/stdc++.h>
using namespace std;

const int N = 200005;
int n, m, cnt = 0;
vector<int> adj[N];
int comp[N], sz[N];

void bfs(int s) {
    queue<int> q;
    q.push(s);
    comp[s] = cnt;
    while (!q.empty()) {
        int u = q.front(); q.pop();
        sz[cnt]++;
        for (int v : adj[u])
            if (!comp[v]) { comp[v] = cnt; q.push(v); }
    }
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> m;
    for (int i = 0; i < m; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    for (int v = 1; v <= n; v++)
        if (!comp[v]) { cnt++; bfs(v); }  // gặp đỉnh mới: thêm một nhóm
    int best = 0;
    for (int c = 1; c <= cnt; c++) best = max(best, sz[c]);
    cout << cnt << " " << best << "\\n";
    return 0;
}
`,
      explain:
        'Mỗi đỉnh được thăm đúng một lần, mỗi cạnh được xét hai lần, nên độ phức tạp là $O(n + m)$. Mảng `comp` vừa lưu mã nhóm, vừa làm dấu đã thăm.',
    },
  ],
};

export default content;
