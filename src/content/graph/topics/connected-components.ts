import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'connected-components',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Một **thành phần liên thông (connected component)** của đồ thị vô hướng là nhóm đỉnh lớn nhất mà giữa hai đỉnh bất kỳ luôn có đường đi. Bài hay hỏi: có bao nhiêu nhóm, nhóm lớn nhất có mấy đỉnh, hai đỉnh có cùng nhóm không.',
        },
        {
          type: 'p',
          text: 'Cách làm: lần lượt xét từng đỉnh; gặp đỉnh chưa thăm thì đó là một nhóm mới, chạy DFS hoặc BFS từ đỉnh đó để "tô màu" cả nhóm bằng cùng một mã. Nếu cạnh được thêm dần theo thời gian, dùng DSU sẽ tiện hơn.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Khởi tạo `comp[v] = 0` cho mọi đỉnh, `cnt = 0`.',
            'Duyệt `v` từ 1 đến `n`: nếu `comp[v] == 0` thì tăng `cnt`, chạy BFS/DFS từ `v`.',
            'Trong lần duyệt đó, mọi đỉnh gặp được đều gán `comp = cnt` và tăng `sz[cnt]`.',
            'Kết thúc: `cnt` là số thành phần; `u`, `v` cùng nhóm khi `comp[u] == comp[v]`. Độ phức tạp `O(V + E)`.',
          ],
        },
        {
          type: 'table',
          headers: ['Cách làm', 'Khi nào dùng'],
          rows: [
            ['BFS/DFS', 'Đồ thị cho sẵn, cần mã nhóm và kích thước'],
            ['DSU', 'Cạnh thêm dần, xen kẽ truy vấn "cùng nhóm?"'],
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
          text: 'Số cạnh tối thiểu cần thêm để đồ thị liên thông là `cnt - 1`. Dùng BFS thay DFS đệ quy để không lo tràn stack.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Đỉnh cô lập (không có cạnh nào) vẫn là một thành phần, đừng bỏ sót. Với đồ thị có hướng, khái niệm tương ứng là liên thông mạnh, không dùng cách này được.',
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
        'Mỗi đỉnh được thăm đúng một lần: `O(V + E)`. Mảng `comp` vừa lưu mã nhóm vừa làm dấu đã thăm.',
    },
  ],
};

export default content;
