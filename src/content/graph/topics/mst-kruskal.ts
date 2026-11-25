import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'mst-kruskal',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Cây khung nhỏ nhất (Minimum Spanning Tree, MST) là tập `n - 1` cạnh nối tất cả các đỉnh của đồ thị vô hướng liên thông với **tổng trọng số nhỏ nhất**. Ví dụ: nối dây điện cho `n` nhà sao cho tốn ít tiền nhất.',
        },
        {
          type: 'p',
          text: 'Kruskal là thuật toán tham lam: xét các cạnh từ rẻ đến đắt, lấy cạnh nếu nó **không tạo chu trình** với các cạnh đã chọn. Kiểm tra chu trình bằng DSU: cạnh `(u, v)` tạo chu trình khi `u` và `v` đã cùng nhóm.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Sắp xếp danh sách cạnh tăng dần theo trọng số `w`.',
            'Khởi tạo DSU, mỗi đỉnh một nhóm.',
            'Duyệt từng cạnh `(u, v, w)`: nếu `unite(u, v)` thành công thì cộng `w` vào đáp án.',
            'Dừng khi đã chọn đủ `n - 1` cạnh. Nếu duyệt hết mà chưa đủ thì đồ thị không liên thông.',
          ],
        },
        {
          type: 'table',
          headers: ['Cạnh (theo thứ tự)', 'Trọng số', 'Chọn?', 'Lý do'],
          rows: [
            ['1-2', '1', 'Có', '1 và 2 khác nhóm'],
            ['2-3', '2', 'Có', '3 khác nhóm {1, 2}'],
            ['1-3', '3', 'Không', '1 và 3 đã cùng nhóm'],
            ['3-4', '4', 'Có', 'Đủ 3 cạnh, tổng = 7'],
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
          text: 'Lưu cạnh dạng `struct {int w, u, v;}` hoặc `array<int,3>` với `w` đứng đầu để `sort` trực tiếp. Kruskal hợp với đồ thị thưa; đồ thị dày (ma trận kề) thì Prim `O(V^2)` có thể nhanh hơn.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Tổng trọng số cây khung có thể vượt `int`: dùng `long long`. Nhớ kiểm tra đồ thị có liên thông không (đếm số cạnh đã chọn) trước khi in đáp án.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Kruskal dùng DSU',
      source: `// Input: n m, tiếp theo m dòng "u v w" (cạnh vô hướng, đỉnh từ 1)
// Output: tổng trọng số cây khung nhỏ nhất, hoặc -1 nếu không liên thông
#include <bits/stdc++.h>
using namespace std;

const int N = 200005;
int par[N], sz[N];

int find(int x) { return par[x] == x ? x : par[x] = find(par[x]); }

bool unite(int a, int b) {
    a = find(a); b = find(b);
    if (a == b) return false;           // đã cùng nhóm: thêm cạnh sẽ tạo chu trình
    if (sz[a] < sz[b]) swap(a, b);
    par[b] = a; sz[a] += sz[b];
    return true;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    vector<array<int, 3>> edges(m);     // {w, u, v}
    for (auto &e : edges) cin >> e[1] >> e[2] >> e[0];
    sort(edges.begin(), edges.end());   // tăng dần theo trọng số
    for (int i = 1; i <= n; i++) par[i] = i, sz[i] = 1;
    long long total = 0;
    int cnt = 0;
    for (auto &e : edges) {
        if (unite(e[1], e[2])) {
            total += e[0];
            cnt++;
        }
    }
    if (cnt != n - 1) cout << -1 << "\\n";
    else cout << total << "\\n";
    return 0;
}
`,
      explain:
        'Độ phức tạp `O(E log E)` do bước sắp xếp; phần DSU gần như tuyến tính. Tổng trọng số lưu bằng `long long`.',
    },
  ],
};

export default content;
