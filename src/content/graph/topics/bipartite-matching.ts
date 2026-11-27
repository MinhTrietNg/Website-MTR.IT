import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'bipartite-matching',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Cho đồ thị hai phía: bên trái có $n$ đỉnh (ví dụ học sinh), bên phải có $k$ đỉnh (ví dụ đề tài). Mỗi cạnh nối hai đỉnh có thể ghép với nhau. **Cặp ghép cực đại (maximum matching)** là tập cạnh nhiều nhất sao cho mỗi đỉnh thuộc tối đa một cạnh của tập.',
        },
        {
          type: 'p',
          text: "Thuật toán Kuhn dựa trên **đường tăng (augmenting path)**. Ta thử ghép đỉnh trái $u$ với một đỉnh phải $v$. Nếu $v$ còn trống thì ghép ngay; nếu $v$ đã ghép với đỉnh trái $u'$ thì gọi đệ quy để chuyển $u'$ sang một đỉnh phải khác. Chuyển được thì $u$ nhận $v$ và số cặp tăng thêm 1.",
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Gán $\\mathit{mt}[v] = 0$ cho mọi đỉnh phải $v$; giá trị 0 nghĩa là $v$ chưa ghép.',
            'Với mỗi đỉnh trái $u$, xóa mảng `used` rồi gọi `tryKuhn(u)`.',
            'Hàm `tryKuhn(u)` duyệt từng đỉnh $v$ kề $u$ chưa được đánh dấu trong `used`, rồi đánh dấu $v$. Nếu $v$ chưa ghép, hoặc lời gọi `tryKuhn(mt[v])` thành công, thì gán `mt[v] = u` và trả về `true`.',
            'Đáp án là số lần `tryKuhn` thành công. Độ phức tạp $O(V E)$, với $V$ là số đỉnh và $E$ là số cạnh.',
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
          text: 'Có hai cách tăng tốc: chỉ xóa `used` khi `tryKuhn` vừa thành công, hoặc ghép tham lam một lượt trước khi chạy Kuhn. Định lý König: trên đồ thị hai phía, số cặp ghép cực đại bằng số đỉnh của **phủ đỉnh nhỏ nhất (minimum vertex cover)**.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên xóa `used` trước mỗi đỉnh trái thì sẽ thiếu cặp. Cạnh chỉ cần lưu một chiều, từ trái sang phải. Đánh số hai phía riêng để không lẫn chỉ số.',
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
        'Mỗi lượt `tryKuhn` tốn $O(E)$, nên tổng là $O(V E)$, với $V$ là số đỉnh và $E$ là số cạnh. Cách này đủ nhanh khi $n$ khoảng $10^3$. Nhớ xóa `used` trước mỗi lượt.',
    },
  ],
};

export default content;
