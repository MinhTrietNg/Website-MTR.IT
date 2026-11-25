import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'bellman-ford',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bellman-Ford tìm đường đi ngắn nhất từ một nguồn khi đồ thị **có cạnh âm**, và phát hiện được **chu trình âm** (chu trình có tổng trọng số âm, đi vòng mãi thì đường càng ngắn).',
        },
        {
          type: 'p',
          text: 'Ý tưởng: đường ngắn nhất (nếu tồn tại) có không quá `n - 1` cạnh. Lặp `n - 1` vòng, mỗi vòng thử relax **mọi cạnh**. Sau vòng thứ `k`, mọi đường ngắn nhất dùng tối đa `k` cạnh đã đúng. Nếu vòng thứ `n` vẫn còn cạnh relax được thì có chu trình âm. **SPFA** là cải tiến: chỉ relax từ các đỉnh vừa thay đổi, dùng queue; thường nhanh nhưng trường hợp xấu vẫn `O(V * E)`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Gán `dist[v] = INF`, `dist[s] = 0`.',
            'Lặp `n - 1` lần: với mỗi cạnh `(u, v, w)`, nếu `dist[u] != INF` và `dist[u] + w < dist[v]` thì cập nhật `dist[v]`.',
            'Chạy thêm một vòng: nếu còn cạnh relax được thì có chu trình âm tới được từ `s`.',
            'Có thể dừng sớm nếu một vòng không thay đổi gì. Độ phức tạp `O(V * E)`.',
          ],
        },
        {
          type: 'table',
          headers: ['Tiêu chí', 'Bellman-Ford', 'SPFA', 'Dijkstra'],
          rows: [
            ['Cạnh âm', 'Được', 'Được', 'Không'],
            ['Phát hiện chu trình âm', 'Có', 'Có (đỉnh vào queue `>= n` lần)', 'Không'],
            ['Độ phức tạp xấu nhất', '`O(V * E)`', '`O(V * E)`', '`O((V + E) log V)`'],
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
          text: 'Lưu đồ thị dạng danh sách cạnh `vector<array<long long,3>>` là tiện nhất. Thêm cờ `changed` để thoát sớm khi không còn cập nhật.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Phải kiểm tra `dist[u] != INF` trước khi relax, nếu không `INF + w` (với `w` âm) sẽ cho giá trị sai. Dùng `long long`. Chu trình âm không tới được từ `s` thì không ảnh hưởng đáp án.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Bellman-Ford có phát hiện chu trình âm',
      source: `// Input: n m s, tiếp theo m dòng "u v w" (cạnh có hướng, w có thể âm, đỉnh từ 1)
// Output: NEGATIVE CYCLE, hoặc dist[1..n] (INF nếu không tới được)
#include <bits/stdc++.h>
using namespace std;

typedef long long ll;
const ll INF = 1e18;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m, s;
    cin >> n >> m >> s;
    vector<array<ll, 3>> edges(m);
    for (auto &e : edges) cin >> e[0] >> e[1] >> e[2];
    vector<ll> dist(n + 1, INF);
    dist[s] = 0;
    for (int it = 1; it <= n - 1; it++) {
        bool changed = false;
        for (auto &e : edges) {
            int u = e[0], v = e[1];
            ll w = e[2];
            if (dist[u] != INF && dist[u] + w < dist[v]) { // không relax từ INF
                dist[v] = dist[u] + w;
                changed = true;
            }
        }
        if (!changed) break;          // dừng sớm
    }
    for (auto &e : edges) {           // vòng thứ n: còn relax được là có chu trình âm
        int u = e[0], v = e[1];
        if (dist[u] != INF && dist[u] + e[2] < dist[v]) {
            cout << "NEGATIVE CYCLE\\n";
            return 0;
        }
    }
    for (int v = 1; v <= n; v++) {
        if (dist[v] == INF) cout << "INF";
        else cout << dist[v];
        cout << " \\n"[v == n];
    }
    return 0;
}
`,
      explain:
        'Độ phức tạp `O(V * E)`, hợp với `n * m` khoảng `10^7`. Điều kiện `dist[u] != INF` là bắt buộc khi có cạnh âm.',
    },
  ],
};

export default content;
