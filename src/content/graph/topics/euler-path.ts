import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'euler-path',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Đường đi Euler (Eulerian path)** đi qua **mỗi cạnh đúng một lần**. Nếu điểm đầu trùng điểm cuối, đó là **chu trình Euler (Eulerian circuit)**. Đây là bài "vẽ hình một nét" quen thuộc.',
        },
        {
          type: 'p',
          text: 'Điều kiện trên đồ thị vô hướng (các cạnh nằm trong một thành phần liên thông): chu trình Euler tồn tại khi **mọi đỉnh có bậc chẵn**; đường đi Euler tồn tại khi có **đúng 0 hoặc 2 đỉnh bậc lẻ**, và phải xuất phát từ một đỉnh bậc lẻ. Thuật toán Hierholzer: đi tùy ý theo cạnh chưa dùng; khi kẹt ở một đỉnh thì ghi đỉnh đó vào kết quả và lùi lại.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Đếm bậc; kiểm tra số đỉnh bậc lẻ là 0 hoặc 2. Chọn `start` là đỉnh bậc lẻ (nếu có), ngược lại là đỉnh có cạnh.',
            'Dùng stack, đẩy `start`. Xét đỉnh `u` ở đỉnh stack.',
            'Nếu `u` còn cạnh chưa dùng thì đánh dấu cạnh đó, đẩy đầu kia vào stack.',
            'Nếu không còn cạnh thì lấy `u` khỏi stack và thêm vào kết quả.',
            'Kết quả (đảo ngược) là đường Euler nếu đủ `m + 1` đỉnh. Độ phức tạp `O(V + E)`.',
          ],
        },
        {
          type: 'table',
          headers: ['Loại đồ thị', 'Chu trình Euler', 'Đường đi Euler'],
          rows: [
            ['Vô hướng', 'Mọi đỉnh bậc chẵn', '0 hoặc 2 đỉnh bậc lẻ'],
            ['Có hướng', 'Mọi đỉnh `in = out`', 'Một đỉnh `out - in = 1`, một đỉnh `in - out = 1`, còn lại bằng nhau'],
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
          text: 'Giữ con trỏ `ptr[u]` tới cạnh tiếp theo trong `adj[u]` để không duyệt lại các cạnh đã dùng; nhờ vậy thuật toán đúng `O(V + E)`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Điều kiện bậc chưa đủ: các cạnh phải cùng một thành phần liên thông. Cách kiểm tra gọn là so độ dài kết quả với `m + 1`. Trên đồ thị vô hướng, mỗi cạnh xuất hiện hai lần trong `adj`, phải đánh dấu theo **chỉ số cạnh**.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Hierholzer tìm đường đi Euler trên đồ thị vô hướng',
      source: `// Input: n m, tiếp theo m dòng "u v" (cạnh vô hướng, đỉnh từ 1, m >= 1)
// Output: dãy m+1 đỉnh của đường đi Euler, hoặc IMPOSSIBLE
#include <bits/stdc++.h>
using namespace std;

const int N = 200005;
int n, m;
vector<pair<int, int>> adj[N];   // {đỉnh kề, chỉ số cạnh}
bool used[N];
int ptr[N], deg[N];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> m;
    for (int i = 0; i < m; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back({v, i});
        adj[v].push_back({u, i});
        deg[u]++; deg[v]++;
    }
    int odd = 0, start = 0;
    for (int v = 1; v <= n; v++) {
        if (deg[v] % 2) { odd++; start = v; }
        if (!start && deg[v]) start = v;
    }
    if (odd != 0 && odd != 2) { cout << "IMPOSSIBLE\\n"; return 0; }
    vector<int> st = {start}, path;
    while (!st.empty()) {
        int u = st.back();
        while (ptr[u] < (int)adj[u].size() && used[adj[u][ptr[u]].second]) ptr[u]++;
        if (ptr[u] == (int)adj[u].size()) {   // kẹt: ghi u vào kết quả
            path.push_back(u);
            st.pop_back();
        } else {
            auto [v, id] = adj[u][ptr[u]];
            used[id] = true;                  // đánh dấu theo chỉ số cạnh
            st.push_back(v);
        }
    }
    if ((int)path.size() != m + 1) { cout << "IMPOSSIBLE\\n"; return 0; } // không liên thông
    reverse(path.begin(), path.end());
    for (int i = 0; i <= m; i++) cout << path[i] << " \\n"[i == m];
    return 0;
}
`,
      explain:
        'Mỗi cạnh được dùng đúng một lần nhờ con trỏ `ptr`: `O(V + E)`. Kiểm tra `path.size() == m + 1` để loại trường hợp cạnh không liên thông.',
    },
  ],
};

export default content;
