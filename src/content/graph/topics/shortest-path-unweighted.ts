import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'shortest-path-unweighted',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Khi mọi cạnh có cùng độ dài (hoặc chỉ đếm số bước), đường đi ngắn nhất chính là đường **ít cạnh nhất**. BFS giải đúng bài này vì nó thăm đỉnh theo từng lớp khoảng cách tăng dần.',
        },
        {
          type: 'p',
          text: 'Ngoài độ dài, đề thường yêu cầu **in ra đường đi**. Ta lưu `par[v]` là đỉnh đứng ngay trước `v` trên đường ngắn nhất, rồi truy ngược từ đích về nguồn và đảo lại. Muốn khoảng cách từ nhiều nguồn cùng lúc (ví dụ: ô gần lối thoát nhất), đẩy tất cả nguồn vào queue với `dist = 0` (BFS đa nguồn).',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'BFS từ `s`, khi gán `dist[v] = dist[u] + 1` thì ghi `par[v] = u`.',
            'Nếu `dist[t] == -1` thì không có đường đi.',
            'Ngược lại, đi `v = t, par[t], par[par[t]], ...` tới `s`, lưu vào mảng.',
            'Đảo ngược mảng để được đường đi từ `s` tới `t`. Độ phức tạp `O(V + E)`.',
          ],
        },
        {
          type: 'table',
          headers: ['Loại trọng số', 'Thuật toán phù hợp'],
          rows: [
            ['Mọi cạnh bằng nhau', 'BFS, `O(V + E)`'],
            ['Chỉ có 0 và 1', 'BFS 0-1 với deque, `O(V + E)`'],
            ['Không âm, tùy ý', 'Dijkstra, `O((V + E) log V)`'],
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
          text: 'Nếu đề muốn đường đi có thứ tự từ điển nhỏ nhất, sắp xếp `adj[u]` tăng dần trước khi BFS từ đích ngược về hoặc xử lý từng lớp.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Không dùng DFS để tìm đường ngắn nhất: DFS tìm được **một** đường, không chắc là ngắn nhất. Nhớ xử lý trường hợp `s == t` và trường hợp không tới được.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'BFS tìm và in đường đi ngắn nhất từ s tới t',
      source: `// Input: n m s t, tiếp theo m dòng "u v" (cạnh vô hướng, đỉnh từ 1)
// Output: độ dài đường ngắn nhất và các đỉnh trên đường, hoặc -1
#include <bits/stdc++.h>
using namespace std;

const int N = 200005;
int n, m, s, t;
vector<int> adj[N];
int dist[N], par[N];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> m >> s >> t;
    for (int i = 0; i < m; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    fill(dist, dist + n + 1, -1);
    queue<int> q;
    dist[s] = 0; par[s] = 0;
    q.push(s);
    while (!q.empty()) {
        int u = q.front(); q.pop();
        for (int v : adj[u]) if (dist[v] == -1) {
            dist[v] = dist[u] + 1;
            par[v] = u;                 // ghi lại đỉnh đứng trước v
            q.push(v);
        }
    }
    if (dist[t] == -1) { cout << -1 << "\\n"; return 0; }
    vector<int> path;
    for (int v = t; v != 0; v = par[v]) path.push_back(v); // truy ngược
    reverse(path.begin(), path.end());
    cout << dist[t] << "\\n";
    for (int i = 0; i < (int)path.size(); i++)
        cout << path[i] << " \\n"[i + 1 == (int)path.size()];
    return 0;
}
`,
      explain:
        'BFS chạy `O(V + E)`, truy vết mất thêm `O(V)`. Dùng `par[s] = 0` làm điểm dừng vì đỉnh đánh số từ 1.',
    },
  ],
};

export default content;
