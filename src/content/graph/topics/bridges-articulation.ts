import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'bridges-articulation',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài này xét đồ thị vô hướng với hai khái niệm sau:',
        },
        {
          type: 'list',
          items: [
            '**Cầu (bridge)**: cạnh mà khi xóa đi thì số thành phần liên thông tăng, ví dụ con đường duy nhất nối hai khu dân cư.',
            '**Khớp (articulation point)**: đỉnh mà khi xóa đi cùng các cạnh nối với nó thì số thành phần liên thông tăng.',
          ],
        },
        {
          type: 'p',
          text: 'Thuật toán Tarjan chạy một lần DFS và gán cho mỗi đỉnh $u$ hai số. Số $\\mathit{num}[u]$ là thứ tự thăm $u$. Số $\\mathit{low}[u]$ là giá trị $\\mathit{num}$ nhỏ nhất mà cây con gốc $u$ với tới được bằng một cạnh ngược.',
        },
        {
          type: 'p',
          text: 'Xét $v$ là con của $u$ trong cây DFS. Nếu cây con gốc $v$ không với tới được $u$ hay tổ tiên nào của $u$ thì cạnh $(u, v)$ là cầu. Bỏ hết cầu thì đồ thị tách thành các **thành phần 2-cạnh liên thông**; tách tại các khớp thì được các thành phần 2-đỉnh liên thông.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'DFS từ đỉnh $u$: gán `num[u] = low[u] = ++timer`.',
            'Với cạnh tới đỉnh $v$ đã thăm, trừ cạnh vừa đi xuống $u$: gán `low[u] = min(low[u], num[v])`.',
            'Với $v$ chưa thăm: gọi `dfs(v)`, rồi gán `low[u] = min(low[u], low[v])`.',
            'Nếu $\\mathit{low}[v] > \\mathit{num}[u]$ thì cạnh $(u, v)$ là cầu.',
            'Nếu $\\mathit{low}[v] \\ge \\mathit{num}[u]$ và $u$ không phải gốc thì $u$ là khớp. Gốc là khớp khi nó có từ hai con trở lên trong cây DFS.',
          ],
        },
        {
          type: 'table',
          headers: ['Điều kiện', 'Kết luận'],
          rows: [
            ['$\\mathit{low}[v] > \\mathit{num}[u]$', 'Cạnh $(u, v)$ là cầu'],
            ['$\\mathit{low}[v] \\ge \\mathit{num}[u]$ và $u$ không phải gốc', '$u$ là khớp'],
            ['$u$ là gốc và có từ 2 con trong cây DFS', '$u$ là khớp'],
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
          text: 'Để bỏ qua cạnh vừa đi xuống, truyền chỉ số của cạnh cha chứ không truyền đỉnh cha. Cách này đúng cả khi có cạnh lặp: giữa $u$ và $v$ có hai cạnh song song thì không cạnh nào là cầu.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Đồ thị có thể không liên thông, nên phải gọi DFS từ mọi đỉnh chưa thăm. Một khớp có thể thỏa điều kiện nhiều lần; dùng mảng `bool` để không đếm trùng. Với đồ thị lớn, đệ quy sâu dễ làm tràn stack.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Tarjan tìm cầu và khớp',
      source: `// Input: n m, tiếp theo m dòng "u v" (cạnh vô hướng, đỉnh từ 1)
// Output: số cầu, số khớp
#include <bits/stdc++.h>
using namespace std;

const int N = 200005;
int n, m, timer_ = 0, bridges = 0;
vector<pair<int, int>> adj[N];   // {đỉnh kề, chỉ số cạnh}
int num[N], low[N];
bool isCut[N];

void dfs(int u, int pe) {        // pe: chỉ số cạnh đi xuống u
    num[u] = low[u] = ++timer_;
    int child = 0;
    for (auto [v, id] : adj[u]) {
        if (id == pe) continue;
        if (num[v]) low[u] = min(low[u], num[v]);  // cạnh ngược
        else {
            dfs(v, id);
            child++;
            low[u] = min(low[u], low[v]);
            if (low[v] > num[u]) bridges++;          // u-v là cầu
            if (pe != -1 && low[v] >= num[u]) isCut[u] = true;
        }
    }
    if (pe == -1 && child >= 2) isCut[u] = true;     // gốc có >= 2 con
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> m;
    for (int i = 0; i < m; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back({v, i});
        adj[v].push_back({u, i});
    }
    for (int u = 1; u <= n; u++)
        if (!num[u]) dfs(u, -1);
    int cuts = 0;
    for (int u = 1; u <= n; u++) cuts += isCut[u];
    cout << bridges << " " << cuts << "\\n";
    return 0;
}
`,
      explain:
        'Chương trình chạy một lần DFS nên độ phức tạp là $O(n + m)$, với $n$ là số đỉnh, $m$ là số cạnh. Cạnh cha được bỏ qua theo chỉ số cạnh, nên kết quả vẫn đúng khi có cạnh lặp.',
    },
  ],
};

export default content;
