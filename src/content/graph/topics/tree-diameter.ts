import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'tree-diameter',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Đường kính (diameter)** của cây là đường đi dài nhất giữa hai đỉnh bất kỳ. Ví dụ: hai thành phố xa nhau nhất trong mạng đường không có vòng.',
        },
        {
          type: 'p',
          text: 'Mẹo hai lần duyệt: từ đỉnh bất kỳ, tìm đỉnh xa nhất `a`; `a` chắc chắn là một đầu của đường kính. Từ `a`, tìm đỉnh xa nhất `b`; khoảng cách `a`–`b` chính là đường kính. Cách này đúng với trọng số **không âm**. Cách khác là quy hoạch động trên cây: tại mỗi đỉnh ghép hai nhánh sâu nhất.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Duyệt (BFS/DFS) từ đỉnh 1, tính khoảng cách tới mọi đỉnh; chọn `a` là đỉnh xa nhất.',
            'Duyệt lại từ `a`, tính khoảng cách; chọn `b` là đỉnh xa nhất.',
            'Đường kính bằng `dist[b]`. Muốn in đường đi thì lưu `par` ở lần duyệt thứ hai.',
            'Độ phức tạp `O(n)`.',
          ],
        },
        {
          type: 'table',
          headers: ['Lần duyệt', 'Xuất phát', 'Đỉnh xa nhất', 'Khoảng cách'],
          rows: [
            ['1', '1', '`a`', 'Không quan trọng'],
            ['2', '`a`', '`b`', 'Đường kính'],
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
          text: 'Viết một hàm `far(s)` trả về đỉnh xa nhất và điền mảng `dist`; gọi hai lần là xong. Duyệt bằng stack/queue tự quản lý để không lo đệ quy sâu.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Mẹo hai lần duyệt **sai** khi có cạnh âm; khi đó dùng DP trên cây. Trọng số lớn thì `dist` phải là `long long`.',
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
        'Hai lần duyệt, mỗi lần `O(n)`. Trên cây đường đi là duy nhất nên duyệt bằng stack vẫn cho khoảng cách đúng.',
    },
  ],
};

export default content;
