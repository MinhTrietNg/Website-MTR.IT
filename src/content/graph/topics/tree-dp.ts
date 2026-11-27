import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'tree-dp',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Quy hoạch động trên cây (tree DP) tính đáp án cho mỗi cây con từ đáp án của các cây con nhỏ hơn. Cây con của các con rời nhau, nên kết quả tại $u$ chỉ phụ thuộc vào kết quả tại các con của $u$.',
        },
        {
          type: 'p',
          text: 'Bài mẫu là **tập độc lập có trọng số lớn nhất**: chọn một số đỉnh, không có hai đỉnh nào kề nhau, sao cho tổng giá trị lớn nhất. Đỉnh $u$ có giá trị $a[u]$. Gọi $\\mathit{dp}[u][1]$ là tổng tốt nhất trong cây con gốc $u$ khi chọn $u$, còn $\\mathit{dp}[u][0]$ là tổng tốt nhất khi không chọn $u$.',
        },
        {
          type: 'p',
          text: 'Chọn $u$ thì không được chọn con nào của $u$. Không chọn $u$ thì mỗi con tự lấy phương án tốt hơn. Với $v$ chạy qua các con của $u$:',
        },
        {
          type: 'math',
          tex: '\\begin{aligned} \\mathit{dp}[u][1] &= a[u] + \\sum_{v} \\mathit{dp}[v][0] \\\\ \\mathit{dp}[u][0] &= \\sum_{v} \\max(\\mathit{dp}[v][0], \\mathit{dp}[v][1]) \\end{aligned}',
          caption: 'Tập độc lập lớn nhất trên cây',
        },
        {
          type: 'p',
          text: 'Ký hiệu tổng (chữ sigma lớn) có chỉ số $v$ ở dưới nghĩa là cộng trên mọi con $v$ của $u$. Lá không có con nên tổng bằng 0.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'DFS từ gốc và tính xong mọi con trước khi tính cho $u$, tức duyệt theo hậu thứ tự (post-order).',
            'Khởi tạo $\\mathit{dp}[u][1] = a[u]$ và $\\mathit{dp}[u][0] = 0$.',
            'Với mỗi con $v$, chạy hai câu lệnh `dp[u][1] += dp[v][0]` và `dp[u][0] += max(dp[v][0], dp[v][1])`.',
            'Với gốc $r$, đáp án là $\\max(\\mathit{dp}[r][0], \\mathit{dp}[r][1])$. Độ phức tạp $O(n)$.',
          ],
        },
        {
          type: 'table',
          headers: ['Trạng thái', 'Ý nghĩa', 'Công thức'],
          rows: [
            ['$\\mathit{dp}[u][1]$', 'Chọn $u$', '$a[u]$ cộng tổng $\\mathit{dp}[v][0]$ của các con'],
            ['$\\mathit{dp}[u][0]$', 'Không chọn $u$', 'Tổng $\\max(\\mathit{dp}[v][0], \\mathit{dp}[v][1])$ của các con'],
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
          text: 'Khi định nghĩa trạng thái, tự hỏi: cần biết gì về $u$ để ghép với cha? Thường chỉ cần thêm một chiều nhỏ, như chọn hay không chọn $u$, màu của $u$, hoặc số đỉnh đã lấy.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Tổng giá trị dễ vượt `int`, nên dùng `long long`. Cây sâu làm tràn stack đệ quy; khi đó duyệt BFS rồi tính quy hoạch động theo thứ tự ngược.',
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
        'Mỗi đỉnh được tính một lần nên độ phức tạp là $O(n)$. Con phải được tính xong trước cha.',
    },
  ],
};

export default content;
