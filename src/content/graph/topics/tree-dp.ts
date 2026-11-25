import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'tree-dp',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Quy hoạch động trên cây (tree DP) tính đáp án cho mỗi cây con từ đáp án của các cây con nhỏ hơn. Cây con của các con rời nhau, nên kết quả tại `u` chỉ phụ thuộc vào kết quả tại các con của `u`.',
        },
        {
          type: 'p',
          text: 'Bài mẫu: **tập độc lập có trọng số lớn nhất** (chọn các đỉnh, không chọn hai đỉnh kề nhau, tổng giá trị lớn nhất). Gọi `dp[u][1]` là tổng tốt nhất trong cây con `u` khi **chọn** `u`, `dp[u][0]` khi **không chọn** `u`. Chọn `u` thì không được chọn con; không chọn `u` thì mỗi con tự do lấy phương án tốt hơn.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'DFS từ gốc; xử lý xong mọi con trước khi tính cho `u` (thứ tự hậu thứ tự, post-order).',
            'Khởi tạo `dp[u][1] = a[u]`, `dp[u][0] = 0`.',
            'Với mỗi con `v`: `dp[u][1] += dp[v][0]`; `dp[u][0] += max(dp[v][0], dp[v][1])`.',
            'Đáp án là `max(dp[root][0], dp[root][1])`. Độ phức tạp `O(n)`.',
          ],
        },
        {
          type: 'table',
          headers: ['Trạng thái', 'Ý nghĩa', 'Công thức'],
          rows: [
            ['`dp[u][1]`', 'Chọn `u`', '`a[u] + tổng dp[v][0]`'],
            ['`dp[u][0]`', 'Không chọn `u`', '`tổng max(dp[v][0], dp[v][1])`'],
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
          text: 'Khi định nghĩa trạng thái, hỏi: "cần biết gì về `u` để ghép với cha?". Thường chỉ cần thêm một chiều nhỏ như chọn/không chọn, màu của `u`, hoặc số đỉnh đã lấy.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Tổng giá trị dễ vượt `int`, dùng `long long`. Cây sâu làm tràn stack đệ quy; có thể duyệt BFS rồi tính DP theo thứ tự ngược.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Tập độc lập trọng số lớn nhất trên cây',
      source: `// Input: n, dòng tiếp theo a[1..n], rồi n-1 dòng "u v" (cạnh của cây)
// Output: tổng lớn nhất của tập đỉnh không có hai đỉnh kề nhau
#include <bits/stdc++.h>
using namespace std;

typedef long long ll;
const int N = 200005;
int n;
vector<int> adj[N];
ll a[N], dp[N][2];

void dfs(int u, int p) {
    dp[u][1] = a[u];
    dp[u][0] = 0;
    for (int v : adj[u]) {
        if (v == p) continue;
        dfs(v, u);                            // tính xong cây con v trước
        dp[u][1] += dp[v][0];                 // chọn u: không chọn v
        dp[u][0] += max(dp[v][0], dp[v][1]);  // không chọn u: v tùy ý
    }
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n;
    for (int i = 1; i <= n; i++) cin >> a[i];
    for (int i = 0; i < n - 1; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    dfs(1, 0);
    cout << max(dp[1][0], dp[1][1]) << "\\n";
    return 0;
}
`,
      explain:
        'Mỗi đỉnh tính một lần nên độ phức tạp `O(n)`. Con phải được tính xong trước cha.',
    },
  ],
};

export default content;
