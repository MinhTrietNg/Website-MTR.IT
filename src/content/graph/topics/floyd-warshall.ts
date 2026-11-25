import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'floyd-warshall',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Floyd-Warshall tìm đường đi ngắn nhất giữa **mọi cặp đỉnh** trong một lần chạy. Hợp với đồ thị nhỏ (`n <= 400` hoặc khoảng đó) và nhiều truy vấn khoảng cách.',
        },
        {
          type: 'p',
          text: 'Đây là quy hoạch động: `d[i][j]` là đường ngắn nhất từ `i` tới `j` chỉ được đi qua các đỉnh trung gian thuộc `{1..k}`. Khi thêm đỉnh `k`, đường tốt nhất hoặc không qua `k`, hoặc đi `i -> k -> j`. Vì vậy `d[i][j] = min(d[i][j], d[i][k] + d[k][j])`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Khởi tạo `d[i][i] = 0`, `d[i][j] = w` nếu có cạnh, còn lại `INF`.',
            'Ba vòng lặp lồng nhau, **vòng `k` ngoài cùng**, rồi `i`, rồi `j`.',
            'Nếu `d[i][k]` và `d[k][j]` đều khác `INF`: `d[i][j] = min(d[i][j], d[i][k] + d[k][j])`.',
            'Sau khi chạy, `d[i][i] < 0` nghĩa là `i` nằm trên chu trình âm. Độ phức tạp `O(V^3)`.',
          ],
        },
        {
          type: 'table',
          headers: ['Bài toán', 'Thuật toán nên dùng'],
          rows: [
            ['Một nguồn, trọng số không âm', 'Dijkstra'],
            ['Một nguồn, có cạnh âm', 'Bellman-Ford / SPFA'],
            ['Mọi cặp, `n` nhỏ', 'Floyd-Warshall'],
            ['Không trọng số', 'BFS'],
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
          text: 'Đọc cạnh bằng `d[u][v] = min(d[u][v], w)` để xử lý cạnh lặp. Floyd cũng dùng được cho bao đóng bắc cầu: thay `min` bằng `reach[i][j] |= reach[i][k] && reach[k][j]`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Đặt vòng `k` ở trong là **sai**. Chọn `INF` khoảng `1e18` thì `INF + INF` tràn `long long`; kiểm tra khác `INF` trước khi cộng hoặc chọn `INF = 1e15`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Floyd-Warshall cho mọi cặp đỉnh',
      source: `// Input: n m q, m dòng "u v w" (cạnh vô hướng, đỉnh từ 1), rồi q dòng "u v"
// Output: với mỗi truy vấn in khoảng cách ngắn nhất, -1 nếu không có đường
#include <bits/stdc++.h>
using namespace std;

typedef long long ll;
const int N = 405;
const ll INF = 1e18;
ll d[N][N];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m, q;
    cin >> n >> m >> q;
    for (int i = 1; i <= n; i++)
        for (int j = 1; j <= n; j++) d[i][j] = (i == j ? 0 : INF);
    for (int i = 0; i < m; i++) {
        int u, v; ll w;
        cin >> u >> v >> w;
        d[u][v] = min(d[u][v], w);    // giữ cạnh nhỏ nhất nếu có cạnh lặp
        d[v][u] = min(d[v][u], w);
    }
    for (int k = 1; k <= n; k++)      // k phải là vòng ngoài cùng
        for (int i = 1; i <= n; i++) {
            if (d[i][k] == INF) continue;
            for (int j = 1; j <= n; j++)
                if (d[k][j] != INF && d[i][k] + d[k][j] < d[i][j])
                    d[i][j] = d[i][k] + d[k][j];
        }
    while (q--) {
        int u, v;
        cin >> u >> v;
        cout << (d[u][v] == INF ? -1 : d[u][v]) << "\\n";
    }
    return 0;
}
`,
      explain:
        'Độ phức tạp `O(V^3)` thời gian và `O(V^2)` bộ nhớ, mỗi truy vấn `O(1)`. Vòng `k` luôn đặt ngoài cùng.',
    },
  ],
};

export default content;
