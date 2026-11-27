import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'floyd-warshall',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Floyd-Warshall tìm đường đi ngắn nhất giữa mọi cặp đỉnh trong một lần chạy. Thuật toán hợp với đồ thị nhỏ, cỡ $n \\le 400$ đỉnh, và với bài có nhiều truy vấn khoảng cách.',
        },
        {
          type: 'p',
          text: 'Floyd-Warshall là một thuật toán quy hoạch động. Gọi $d[k][i][j]$ là độ dài đường ngắn nhất từ $i$ tới $j$ khi chỉ được đi qua các đỉnh trung gian trong tập $\\{1, 2, \\dots, k\\}$. Khi thêm đỉnh $k$, đường tốt nhất hoặc không qua $k$, hoặc đi từ $i$ tới $k$ rồi từ $k$ tới $j$. Vì vậy:',
        },
        {
          type: 'math',
          tex: '\\begin{aligned} d[k][i][j] = \\min\\bigl(&d[k-1][i][j],\\\\ &d[k-1][i][k] + d[k-1][k][j]\\bigr) \\end{aligned}',
          caption: 'Truy hồi Floyd-Warshall',
        },
        {
          type: 'p',
          text: 'Code mẫu bỏ chiều $k$, chỉ giữ một mảng hai chiều và chạy câu lệnh: `d[i][j] = min(d[i][j], d[i][k] + d[k][j])`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Khởi tạo $d[i][i] = 0$. Nếu có cạnh nối $i$ với $j$ thì $d[i][j]$ bằng trọng số cạnh đó, còn lại bằng $+\\infty$ (trong code là `INF`).',
            'Viết ba vòng lặp lồng nhau theo thứ tự $k$, $i$, $j$; **vòng $k$ phải ở ngoài cùng**.',
            'Nếu $d[i][k]$ và $d[k][j]$ đều khác $+\\infty$ thì gán `d[i][j] = min(d[i][j], d[i][k] + d[k][j])`.',
            'Sau khi chạy xong, $d[i][i] < 0$ nghĩa là đỉnh $i$ nằm trên một chu trình âm. Độ phức tạp $O(n^3)$, với $n$ là số đỉnh.',
          ],
        },
        {
          type: 'table',
          headers: ['Bài toán', 'Thuật toán nên dùng'],
          rows: [
            ['Một nguồn, trọng số không âm', 'Dijkstra'],
            ['Một nguồn, có cạnh âm', 'Bellman-Ford hoặc SPFA'],
            ['Mọi cặp, $n$ nhỏ', 'Floyd-Warshall'],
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
          text: 'Khi đọc cạnh, gán `d[u][v] = min(d[u][v], w)` để giữ cạnh nhỏ nhất nếu có cạnh lặp. Floyd cũng tính được bao đóng bắc cầu: thay phép lấy min bằng `reach[i][j] |= reach[i][k] && reach[k][j]`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Đặt vòng $k$ ở trong là sai. Nếu chọn `INF` khoảng `1e18` thì `INF + INF` tràn `long long`, nên phải kiểm tra khác `INF` trước khi cộng, hoặc chọn `INF = 1e15`.',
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
        'Thời gian $O(n^3)$, bộ nhớ $O(n^2)$, mỗi truy vấn $O(1)$. Vòng $k$ luôn đặt ngoài cùng.',
    },
  ],
};

export default content;
