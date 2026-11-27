import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'tree-diameter',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Đường kính (diameter)** của cây là đường đi dài nhất giữa hai đỉnh bất kỳ. Chẳng hạn, trong một mạng đường không có vòng, đường kính nối hai thành phố xa nhau nhất.',
        },
        {
          type: 'p',
          text: 'Mẹo hai lần duyệt: từ một đỉnh bất kỳ, tìm đỉnh xa nhất $a$. Đỉnh $a$ luôn là một đầu của đường kính. Từ $a$, tìm đỉnh xa nhất $b$; khoảng cách từ $a$ tới $b$ là đường kính. Cách này đúng khi mọi trọng số không âm.',
        },
        {
          type: 'p',
          text: 'Cách khác là quy hoạch động trên cây: tại mỗi đỉnh, ghép hai nhánh sâu nhất đi xuống từ đỉnh đó.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Duyệt (BFS hoặc DFS) từ đỉnh 1 và tính khoảng cách tới mọi đỉnh. Chọn $a$ là đỉnh xa nhất.',
            'Duyệt lại từ $a$ và tính khoảng cách. Chọn $b$ là đỉnh xa nhất.',
            'Đường kính bằng $\\mathit{dist}[b]$. Muốn in đường đi thì lưu cha $\\mathit{par}[v]$ của từng đỉnh ở lần duyệt thứ hai.',
            'Độ phức tạp $O(n)$.',
          ],
        },
        {
          type: 'table',
          headers: ['Lần duyệt', 'Xuất phát', 'Đỉnh xa nhất', 'Khoảng cách'],
          rows: [
            ['1', '1', '$a$', 'Không dùng tới'],
            ['2', '$a$', '$b$', 'Đường kính'],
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
          text: 'Viết một hàm `far(s)` trả về đỉnh xa nhất và điền mảng `dist`, rồi gọi hàm đó hai lần. Duyệt bằng ngăn xếp hoặc hàng đợi tự quản lý để không lo tràn stack khi đệ quy sâu.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Mẹo hai lần duyệt cho kết quả sai khi có cạnh âm; khi đó dùng quy hoạch động trên cây. Trọng số lớn thì `dist` phải là `long long`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đường kính cây có trọng số bằng hai lần duyệt',
      source: `// Input: n, tiếp theo n-1 dòng "u v w" (cạnh của cây, w >= 0, đỉnh từ 1)
// Output: độ dài đường kính
#include <bits/stdc++.h>
using namespace std;

typedef long long ll;
const int N = 200005;
int n;
vector<pair<int, int>> adj[N];
ll dist[N];

int far(int s) {                      // trả về đỉnh xa s nhất
    fill(dist, dist + n + 1, -1);
    stack<int> st;
    st.push(s); dist[s] = 0;
    while (!st.empty()) {
        int u = st.top(); st.pop();
        for (auto [v, w] : adj[u])
            if (dist[v] == -1) { dist[v] = dist[u] + w; st.push(v); }
    }
    int best = s;
    for (int v = 1; v <= n; v++) if (dist[v] > dist[best]) best = v;
    return best;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n;
    for (int i = 0; i < n - 1; i++) {
        int u, v, w;
        cin >> u >> v >> w;
        adj[u].push_back({v, w});
        adj[v].push_back({u, w});
    }
    int a = far(1);                   // a là một đầu đường kính
    int b = far(a);
    cout << dist[b] << "\\n";
    return 0;
}
`,
      explain:
        'Hai lần duyệt, mỗi lần mất $O(n)$. Trên cây, giữa hai đỉnh chỉ có một đường đi, nên duyệt bằng stack vẫn cho khoảng cách đúng.',
    },
  ],
};

export default content;
