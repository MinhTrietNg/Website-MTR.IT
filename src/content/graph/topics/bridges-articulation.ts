import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'bridges-articulation',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Trên đồ thị vô hướng, **cầu (bridge)** là cạnh mà xóa đi thì số thành phần liên thông tăng. **Khớp (articulation point)** là đỉnh mà xóa đi (cùng các cạnh nối nó) thì số thành phần liên thông tăng. Ví dụ: con đường duy nhất nối hai khu dân cư.',
        },
        {
          type: 'p',
          text: 'Thuật toán Tarjan chạy một lần DFS, gán `num[u]` là thứ tự thăm và `low[u]` là `num` nhỏ nhất mà cây con của `u` **với tới được** bằng một cạnh ngược. Nếu cây con của `v` không thoát được lên trên `u` thì cạnh `u-v` là cầu. Bỏ hết cầu sẽ được các thành phần **2-cạnh liên thông**; tách tại khớp sẽ được các thành phần **2-đỉnh liên thông**.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'DFS từ đỉnh `u`: gán `num[u] = low[u] = ++timer`.',
            'Với cạnh tới `v` đã thăm (không phải cạnh vừa đi xuống): `low[u] = min(low[u], num[v])`.',
            'Với `v` chưa thăm: gọi `dfs(v)`, rồi `low[u] = min(low[u], low[v])`.',
            'Nếu `low[v] > num[u]` thì cạnh `u-v` là cầu.',
            'Nếu `low[v] >= num[u]` và `u` không phải gốc thì `u` là khớp. Gốc là khớp khi có từ 2 con trở lên trong cây DFS.',
          ],
        },
        {
          type: 'table',
          headers: ['Điều kiện', 'Kết luận'],
          rows: [
            ['`low[v] > num[u]`', 'Cạnh `u-v` là cầu'],
            ['`low[v] >= num[u]`, `u` không phải gốc', '`u` là khớp'],
            ['`u` là gốc, số con DFS `>= 2`', '`u` là khớp'],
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
          text: 'Truyền **chỉ số cạnh** cha thay vì đỉnh cha khi bỏ qua cạnh vừa đi xuống. Cách này xử lý đúng cả khi có cạnh lặp (hai cạnh song song giữa `u` và `v` thì không cạnh nào là cầu).',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Đồ thị có thể không liên thông: phải gọi DFS từ mọi đỉnh chưa thăm. Một khớp có thể thỏa điều kiện nhiều lần, dùng mảng `bool` để không đếm trùng. Đồ thị lớn dễ tràn stack đệ quy.',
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
        'Một lần DFS nên độ phức tạp `O(V + E)`. Bỏ qua cạnh cha theo chỉ số cạnh để đúng với cạnh lặp.',
    },
  ],
};

export default content;
