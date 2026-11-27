import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'euler-path',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Đường đi Euler (Eulerian path)** đi qua mỗi cạnh của đồ thị đúng một lần. Nếu điểm đầu trùng điểm cuối thì đó là chu trình Euler (Eulerian circuit). Trò vẽ một hình bằng một nét bút, không nhấc bút và không tô lại nét nào, là bài tìm đường đi Euler.',
        },
        {
          type: 'p',
          text: 'Trên đồ thị vô hướng có mọi cạnh nằm trong cùng một thành phần liên thông, điều kiện tồn tại như sau:',
        },
        {
          type: 'list',
          items: [
            'Chu trình Euler tồn tại khi mọi đỉnh có bậc chẵn.',
            'Đường đi Euler tồn tại khi có đúng 0 hoặc 2 đỉnh bậc lẻ. Khi có 2 đỉnh bậc lẻ, đường đi phải xuất phát từ một trong hai đỉnh đó.',
          ],
        },
        {
          type: 'p',
          text: 'Thuật toán Hierholzer đi tùy ý theo các cạnh chưa dùng. Khi kẹt ở một đỉnh, thuật toán ghi đỉnh đó vào kết quả rồi lùi lại.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Đếm bậc của mọi đỉnh và kiểm tra số đỉnh bậc lẻ là 0 hoặc 2. Chọn đỉnh xuất phát `start` là một đỉnh bậc lẻ nếu có, ngược lại là một đỉnh bất kỳ có cạnh.',
            'Đẩy `start` vào stack. Ở mỗi bước, xét đỉnh $u$ đang nằm ở đỉnh stack.',
            'Nếu $u$ còn cạnh chưa dùng thì đánh dấu cạnh đó và đẩy đầu kia của cạnh vào stack.',
            'Nếu $u$ đã hết cạnh thì lấy $u$ ra khỏi stack và thêm vào kết quả.',
            'Đảo ngược kết quả. Nếu dãy có đủ $m + 1$ đỉnh thì đó là đường đi Euler. Độ phức tạp $O(n + m)$, với $n$ là số đỉnh và $m$ là số cạnh.',
          ],
        },
        {
          type: 'p',
          text: 'Với đồ thị có hướng, gọi $\\mathit{in}[v]$ và $\\mathit{out}[v]$ là số cạnh đi vào và số cạnh đi ra khỏi đỉnh $v$. Bảng dưới so sánh điều kiện tồn tại trên hai loại đồ thị.',
        },
        {
          type: 'table',
          headers: ['Loại đồ thị', 'Chu trình Euler', 'Đường đi Euler'],
          rows: [
            ['Vô hướng', 'Mọi đỉnh bậc chẵn', '0 hoặc 2 đỉnh bậc lẻ'],
            ['Có hướng', 'Mọi đỉnh có $\\mathit{in}[v] = \\mathit{out}[v]$', 'Một đỉnh có $\\mathit{out}[v] - \\mathit{in}[v] = 1$, một đỉnh có $\\mathit{in}[v] - \\mathit{out}[v] = 1$, các đỉnh khác có hai số bằng nhau'],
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
          text: 'Giữ con trỏ `ptr[u]` tới cạnh tiếp theo trong `adj[u]` để không duyệt lại các cạnh đã dùng. Nhờ vậy mỗi cạnh chỉ được xét một lần và thuật toán chạy đúng $O(n + m)$.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Điều kiện về bậc chưa đủ, vì mọi cạnh còn phải nằm trong cùng một thành phần liên thông. Cách kiểm tra gọn là so độ dài kết quả với $m + 1$. Trên đồ thị vô hướng, mỗi cạnh xuất hiện hai lần trong `adj`, nên phải **đánh dấu theo chỉ số cạnh**.',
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
        'Con trỏ `ptr` giúp mỗi cạnh được dùng đúng một lần, nên thuật toán chạy trong $O(n + m)$. Điều kiện `path.size() == m + 1` loại trường hợp các cạnh không cùng một thành phần liên thông.',
    },
  ],
};

export default content;
