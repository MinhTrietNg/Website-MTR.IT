import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'mst-kruskal',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Cây khung nhỏ nhất** (Minimum Spanning Tree, MST) của một đồ thị vô hướng liên thông là tập cạnh nối tất cả các đỉnh, có tổng trọng số nhỏ nhất. Với đồ thị $n$ đỉnh, cây khung gồm $n - 1$ cạnh. Ví dụ: nối dây điện cho $n$ ngôi nhà sao cho tốn ít tiền nhất.',
        },
        {
          type: 'p',
          text: 'Kruskal là thuật toán tham lam. Ta xét các cạnh từ rẻ đến đắt và lấy một cạnh nếu nó không tạo chu trình với các cạnh đã chọn. Việc kiểm tra chu trình dùng DSU: cạnh $(u, v)$ tạo chu trình khi $u$ và $v$ đã cùng nhóm.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Sắp xếp danh sách cạnh tăng dần theo trọng số $w$.',
            'Khởi tạo DSU, mỗi đỉnh một nhóm.',
            'Duyệt từng cạnh $(u, v)$ có trọng số $w$. Nếu `unite(u, v)` trả về `true` thì chọn cạnh này và cộng $w$ vào đáp án.',
            'Dừng khi đã chọn đủ $n - 1$ cạnh. Nếu duyệt hết mà chưa đủ thì đồ thị không liên thông.',
          ],
        },
        {
          type: 'p',
          text: 'Ví dụ với đồ thị 4 đỉnh, các cạnh đã sắp tăng dần theo trọng số:',
        },
        {
          type: 'table',
          headers: ['Cạnh (theo thứ tự)', 'Trọng số', 'Chọn?', 'Lý do'],
          rows: [
            ['$(1, 2)$', '1', 'Có', '1 và 2 khác nhóm'],
            ['$(2, 3)$', '2', 'Có', '3 khác nhóm $\\{1, 2\\}$'],
            ['$(1, 3)$', '3', 'Không', '1 và 3 đã cùng nhóm'],
            ['$(3, 4)$', '4', 'Có', '4 khác nhóm $\\{1, 2, 3\\}$; đủ 3 cạnh, tổng $1 + 2 + 4 = 7$'],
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
          text: 'Lưu cạnh dạng `struct {int w, u, v;}` hoặc `array<int,3>` với trọng số đứng đầu, để gọi `sort` trực tiếp. Kruskal hợp với đồ thị thưa. Với đồ thị dày lưu bằng ma trận kề, Prim $O(n^2)$ có thể nhanh hơn.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Tổng trọng số cây khung có thể vượt phạm vi `int`, nên lưu bằng `long long`. Trước khi in đáp án, kiểm tra đồ thị có liên thông không bằng cách đếm số cạnh đã chọn.',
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
        'Với $n$ đỉnh và $m$ cạnh, độ phức tạp là $O(m \\log m)$ do bước sắp xếp; phần DSU gần như tuyến tính. Tổng trọng số lưu bằng `long long`.',
    },
  ],
};

export default content;
