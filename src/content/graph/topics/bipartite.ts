import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'bipartite',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Một đồ thị là **đồ thị hai phía** (bipartite graph) nếu tập đỉnh chia được thành hai nhóm sao cho mọi cạnh đều nối hai đỉnh khác nhóm. Ví dụ: chia lớp thành hai đội sao cho hai bạn ghét nhau không cùng đội.',
        },
        {
          type: 'p',
          text: 'Để kiểm tra, ta tô mỗi đỉnh bằng một trong hai màu 0 và 1. Đỉnh đầu tiên tô màu 0, các đỉnh kề với nó tô màu 1, đỉnh kề của các đỉnh này lại tô màu 0, và cứ thế tiếp tục. Gặp một cạnh nối hai đỉnh cùng màu thì đồ thị không phải hai phía.',
        },
        {
          type: 'p',
          text: 'Đồ thị là hai phía khi và chỉ khi nó không có chu trình độ dài lẻ.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Đánh dấu mọi đỉnh là chưa tô bằng `color[v] = -1`.',
            'Với mỗi đỉnh chưa tô, tô nó màu 0 rồi chạy BFS từ đỉnh đó.',
            'Lấy đỉnh $u$ khỏi hàng đợi. Với mỗi đỉnh kề $v$ chưa tô, gán `color[v] = 1 - color[u]` rồi đẩy $v$ vào hàng đợi.',
            'Nếu có đỉnh kề $v$ cùng màu với $u$ thì đồ thị không phải hai phía. Độ phức tạp $O(n + m)$, với $n$ là số đỉnh và $m$ là số cạnh.',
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
          text: 'Biểu thức `1 - color[u]` (hoặc `color[u] ^ 1`) cho màu còn lại. Mảng `color` sau khi tô cho luôn cách chia hai nhóm; đề yêu cầu thì in thẳng ra.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Đồ thị có thể không liên thông, nên phải bắt đầu BFS từ mọi đỉnh chưa tô và tô từng thành phần riêng. Đồ thị có khuyên (cạnh nối một đỉnh với chính nó) không bao giờ là hai phía.',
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
        'Mỗi đỉnh được tô một lần và mỗi cạnh được xét hai lần, nên thời gian là $O(n + m)$. Không được bỏ vòng lặp ngoài, vì đồ thị có thể không liên thông.',
    },
  ],
};

export default content;
