import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'bipartite',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Đồ thị **hai phía (bipartite graph)** là đồ thị chia được tập đỉnh thành hai nhóm sao cho mọi cạnh đều nối hai đỉnh **khác nhóm**. Ví dụ: chia lớp thành hai đội sao cho hai bạn ghét nhau không cùng đội.',
        },
        {
          type: 'p',
          text: 'Kiểm tra bằng cách tô hai màu: tô đỉnh đầu màu 0, mọi đỉnh kề phải màu 1, đỉnh kề của chúng lại màu 0... Nếu gặp cạnh nối hai đỉnh cùng màu thì thất bại. Tính chất quan trọng: đồ thị là hai phía khi và chỉ khi **không có chu trình độ dài lẻ**.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Gán `color[v] = -1` cho mọi đỉnh.',
            'Với mỗi đỉnh chưa tô, tô màu 0 và BFS từ đó.',
            'Lấy `u` khỏi queue; với mỗi đỉnh kề `v`: nếu chưa tô thì `color[v] = 1 - color[u]` và đẩy vào queue.',
            'Nếu `color[v] == color[u]` thì đồ thị không phải hai phía. Độ phức tạp `O(V + E)`.',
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
          text: 'Biểu thức `1 - color[u]` (hoặc `color[u] ^ 1`) cho màu đối. Kết quả tô màu chính là cách chia hai nhóm, in thẳng ra nếu đề yêu cầu.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Đồ thị không liên thông: phải bắt đầu BFS từ **mọi** đỉnh chưa tô, mỗi thành phần tô độc lập. Đồ thị có khuyên (cạnh `u-u`) thì chắc chắn không phải hai phía.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Kiểm tra đồ thị hai phía bằng BFS tô màu',
      source: `// Input: n m, tiếp theo m dòng "u v" (cạnh vô hướng, đỉnh từ 1)
// Output: YES và màu (1 hoặc 2) của từng đỉnh, hoặc NO
#include <bits/stdc++.h>
using namespace std;

const int N = 200005;
int n, m;
vector<int> adj[N];
int color[N];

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
    fill(color, color + n + 1, -1);
    bool ok = true;
    for (int s = 1; s <= n && ok; s++) {
        if (color[s] != -1) continue;     // mỗi thành phần tô riêng
        queue<int> q;
        color[s] = 0; q.push(s);
        while (!q.empty() && ok) {
            int u = q.front(); q.pop();
            for (int v : adj[u]) {
                if (color[v] == -1) { color[v] = 1 - color[u]; q.push(v); }
                else if (color[v] == color[u]) { ok = false; break; } // cạnh cùng màu
            }
        }
    }
    if (!ok) { cout << "NO\\n"; return 0; }
    cout << "YES\\n";
    for (int v = 1; v <= n; v++) cout << color[v] + 1 << " \\n"[v == n];
    return 0;
}
`,
      explain:
        'Mỗi đỉnh tô một lần, mỗi cạnh xét hai lần: `O(V + E)`. Đừng quên vòng lặp ngoài cho đồ thị không liên thông.',
    },
  ],
};

export default content;
