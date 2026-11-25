import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'bipartite-matching',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Cho đồ thị hai phía: bên trái `n` đỉnh (ví dụ học sinh), bên phải `k` đỉnh (ví dụ đề tài), cạnh nghĩa là "có thể ghép". **Cặp ghép cực đại (maximum matching)** là tập cạnh lớn nhất sao cho mỗi đỉnh thuộc tối đa một cạnh.',
        },
        {
          type: 'p',
          text: 'Thuật toán Kuhn dựa trên **đường tăng (augmenting path)**: thử ghép đỉnh trái `u` với một đỉnh phải `v`. Nếu `v` còn trống thì ghép luôn; nếu `v` đã ghép với `u2`, thử "đẩy" `u2` sang một đỉnh phải khác bằng đệ quy. Đẩy được thì `u` lấy `v`, số cặp tăng thêm 1.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Gán `mt[v] = 0` (chưa ghép) cho mọi đỉnh phải `v`.',
            'Với mỗi đỉnh trái `u`: xóa mảng `used`, gọi `tryKuhn(u)`.',
            '`tryKuhn(u)`: duyệt từng `v` kề `u` chưa `used`; đánh dấu `used[v]`. Nếu `mt[v] == 0` hoặc `tryKuhn(mt[v])` thành công thì gán `mt[v] = u`, trả về true.',
            'Đếm số lần `tryKuhn` thành công. Độ phức tạp `O(V * E)`.',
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
          text: 'Mẹo tăng tốc: chỉ xóa `used` khi `tryKuhn` vừa thành công, hoặc ghép tham lam trước một lượt. Định lý König: trên đồ thị hai phía, số cặp ghép cực đại bằng **phủ đỉnh nhỏ nhất (minimum vertex cover)**.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên xóa `used` trước mỗi đỉnh trái làm thiếu cặp. Cạnh chỉ cần lưu một chiều từ trái sang phải; đánh số hai phía riêng để không lẫn chỉ số.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Cặp ghép cực đại bằng thuật toán Kuhn',
      source: `// Input: n k m, tiếp theo m dòng "u v" (u thuộc bên trái 1..n, v thuộc bên phải 1..k)
// Output: số cặp ghép cực đại và các cặp (u, v)
#include <bits/stdc++.h>
using namespace std;

const int N = 1005;
int n, k, m;
vector<int> adj[N];
int mt[N];          // mt[v]: đỉnh trái đang ghép với đỉnh phải v
bool used[N];

bool tryKuhn(int u) {
    for (int v : adj[u]) {
        if (used[v]) continue;
        used[v] = true;
        if (mt[v] == 0 || tryKuhn(mt[v])) {   // v trống hoặc đẩy được người cũ
            mt[v] = u;
            return true;
        }
    }
    return false;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> k >> m;
    for (int i = 0; i < m; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
    }
    int res = 0;
    for (int u = 1; u <= n; u++) {
        fill(used, used + k + 1, false);    // xóa đánh dấu cho mỗi lượt
        if (tryKuhn(u)) res++;
    }
    cout << res << "\\n";
    for (int v = 1; v <= k; v++)
        if (mt[v]) cout << mt[v] << " " << v << "\\n";
    return 0;
}
`,
      explain:
        'Mỗi lượt `tryKuhn` tốn `O(E)`, tổng `O(V * E)`, đủ nhanh với `n` khoảng `10^3`. Nhớ xóa `used` trước mỗi lượt.',
    },
  ],
};

export default content;
