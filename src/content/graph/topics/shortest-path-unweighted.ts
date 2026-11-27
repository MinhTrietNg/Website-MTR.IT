import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'shortest-path-unweighted',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Khi mọi cạnh dài như nhau, hoặc đề chỉ đếm số bước, đường đi ngắn nhất là đường đi qua ít cạnh nhất. BFS giải đúng bài này vì nó thăm các đỉnh theo từng lớp, khoảng cách tăng dần.',
        },
        {
          type: 'p',
          text: 'Ngoài độ dài, đề thường yêu cầu in ra đường đi. Gọi $\\mathit{par}[v]$ là đỉnh đứng ngay trước $v$ trên đường ngắn nhất. Ta truy ngược theo $\\mathit{par}$ từ đích về nguồn, rồi đảo lại thứ tự.',
        },
        {
          type: 'p',
          text: 'Có bài có nhiều nguồn và cần khoảng cách tới nguồn gần nhất, ví dụ tìm ô gần lối thoát nhất. Khi đó ta đẩy mọi nguồn vào hàng đợi với khoảng cách 0. Cách này gọi là **BFS đa nguồn**.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Chạy BFS từ $s$. Mỗi khi gán `dist[v] = dist[u] + 1` thì ghi luôn `par[v] = u`.',
            'Nếu `dist[t] == -1` thì không có đường đi từ $s$ tới $t$.',
            'Ngược lại, đi lần lượt qua $t, \\mathit{par}[t], \\mathit{par}[\\mathit{par}[t]], \\dots$ cho tới $s$ và lưu các đỉnh vào một mảng.',
            'Đảo ngược mảng để được đường đi từ $s$ tới $t$. Độ phức tạp là $O(n + m)$, với $n$ là số đỉnh, $m$ là số cạnh.',
          ],
        },
        {
          type: 'p',
          text: 'Bảng dưới cho biết nên dùng thuật toán nào theo loại trọng số. Cột thứ hai tính $\\log n$ theo cơ số 2, nên với $n = 10^5$ thì $\\log n$ chỉ khoảng 17.',
        },
        {
          type: 'table',
          headers: ['Loại trọng số', 'Thuật toán phù hợp'],
          rows: [
            ['Mọi cạnh dài bằng nhau', 'BFS, $O(n + m)$'],
            ['Chỉ có 0 và 1', 'BFS 0-1 với deque, $O(n + m)$'],
            ['Không âm bất kỳ', 'Dijkstra, $O((n + m) \\log n)$'],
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
          text: 'Nếu đề cần đường đi có thứ tự từ điển nhỏ nhất, sắp xếp danh sách kề của mỗi đỉnh tăng dần. Sau đó chạy BFS từ đích ngược về, hoặc xử lý theo từng lớp.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Không dùng DFS để tìm đường ngắn nhất, vì đường DFS tìm được chưa chắc ngắn nhất. Nhớ xử lý trường hợp $s = t$ và trường hợp không tới được $t$.',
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
        'BFS chạy trong $O(n + m)$, truy vết mất thêm $O(n)$. Câu lệnh `par[s] = 0` tạo điểm dừng cho vòng truy ngược, vì đỉnh được đánh số từ 1.',
    },
  ],
};

export default content;
