import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'bellman-ford',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bellman-Ford tìm đường đi ngắn nhất từ một nguồn khi đồ thị có cạnh âm. Thuật toán còn phát hiện được **chu trình âm**, tức chu trình có tổng trọng số âm, đi vòng quanh nó mãi thì đường càng lúc càng ngắn.',
        },
        {
          type: 'p',
          text: 'Đường ngắn nhất, nếu tồn tại, có không quá $n - 1$ cạnh, với $n$ là số đỉnh. Ta lặp $n - 1$ vòng, mỗi vòng thử nới (relax) mọi cạnh. Sau vòng thứ $k$, mọi đường ngắn nhất dùng tối đa $k$ cạnh đã được tính đúng. Nếu tới vòng thứ $n$ vẫn còn cạnh nới được thì đồ thị có chu trình âm.',
        },
        {
          type: 'p',
          text: 'SPFA là bản cải tiến dùng hàng đợi: chỉ nới các cạnh đi ra từ những đỉnh vừa thay đổi. SPFA thường chạy nhanh hơn, nhưng trường hợp xấu nhất vẫn là $O(n m)$, với $m$ là số cạnh.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Khởi tạo $\\mathit{dist}[s] = 0$ và $\\mathit{dist}[v] = +\\infty$ với mọi đỉnh $v$ khác (trong code là `INF`).',
            'Lặp $n - 1$ lần. Mỗi lần, với mỗi cạnh $u \\to v$ trọng số $w$, nếu $\\mathit{dist}[u] \\ne +\\infty$ và $\\mathit{dist}[u] + w < \\mathit{dist}[v]$ thì giảm $\\mathit{dist}[v]$ xuống $\\mathit{dist}[u] + w$.',
            'Chạy thêm một vòng. Nếu còn cạnh nới được thì có chu trình âm mà từ $s$ đi tới được.',
            'Nếu một vòng không thay đổi gì thì dừng sớm. Độ phức tạp $O(n m)$.',
          ],
        },
        {
          type: 'table',
          headers: ['Tiêu chí', 'Bellman-Ford', 'SPFA', 'Dijkstra'],
          rows: [
            ['Cạnh âm', 'Được', 'Được', 'Không'],
            ['Phát hiện chu trình âm', 'Có', 'Có (một đỉnh vào hàng đợi từ $n$ lần)', 'Không'],
            ['Độ phức tạp xấu nhất', '$O(n m)$', '$O(n m)$', '$O((n + m) \\log n)$'],
          ],
        },
        {
          type: 'p',
          text: 'Trong bảng, $\\log n$ là số mũ $k$ thỏa $2^k = n$; với $n = 10^5$ là khoảng 17.',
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
          text: 'Lưu đồ thị dạng danh sách cạnh `vector<array<long long,3>>` là tiện nhất. Thêm cờ `changed` để thoát sớm khi một vòng không còn cập nhật nào.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Phải kiểm tra `dist[u] != INF` trước khi nới cạnh. Nếu không, `INF + w` với trọng số âm sẽ cho giá trị sai. Khoảng cách lưu bằng `long long`. Chu trình âm mà từ $s$ không đi tới được thì không ảnh hưởng tới đáp án.',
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
        'Độ phức tạp $O(n m)$, hợp khi $n m$ khoảng $10^7$. Điều kiện `dist[u] != INF` là bắt buộc khi có cạnh âm.',
    },
  ],
};

export default content;
