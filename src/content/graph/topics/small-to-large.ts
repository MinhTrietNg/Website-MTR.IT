import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'small-to-large',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Nhiều bài hỏi về **mọi cây con**: mỗi cây con có bao nhiêu màu khác nhau, màu nào xuất hiện nhiều nhất... Cách thẳng là dựng lại một `set` cho từng đỉnh, tốn `O(n²)`. Kỹ thuật **gộp nhỏ vào lớn** sửa rất ít: khi gộp tập của con vào tập của cha, luôn đổ tập **nhỏ hơn** vào tập **lớn hơn**.',
        },
        {
          type: 'p',
          text: 'Vì sao nhanh? Xét một phần tử. Mỗi lần nó bị chuyển, nó nằm ở tập nhỏ hơn, nên tập mới chứa nó lớn ít nhất **gấp đôi**. Kích thước không vượt `n`, vậy mỗi phần tử bị chuyển tối đa `log n` lần. Tổng `O(n log n)` lần chèn, nhân thêm `log n` nếu dùng `set`.',
        },
        {
          type: 'p',
          text: 'Ví dụ: cây gốc 1, con là 2 và 3; đỉnh 3 có con 4, 5. Màu `[2, 3, 2, 2, 1]`. Tập của 3 là `{2, 1}`, của 2 là `{3}`. Gộp `{3}` vào `{2, 1}` (đổi chỗ nếu cần) được `{1, 2, 3}`: cây con gốc 1 có 3 màu.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Duyệt các đỉnh theo thứ tự con trước cha (ví dụ ngược thứ tự BFS).',
            'Tại đỉnh `v`, mọi con đã gộp xong vào `S[v]`: ghi đáp án của `v`.',
            'Gộp `S[v]` vào `S[par[v]]`: nếu `S[v]` lớn hơn thì `swap` hai tập trước (`swap` của `set` chỉ tốn `O(1)`), rồi chèn từng phần tử của tập nhỏ vào tập lớn.',
          ],
        },
        {
          type: 'table',
          headers: ['Kỹ thuật', 'Cách làm', 'Độ phức tạp'],
          rows: [
            ['Gộp nhỏ vào lớn', 'Mỗi đỉnh giữ một `set`/`map`, đổ tập nhỏ vào tập lớn', '`O(n log² n)` với `set`'],
            ['DSU on tree (Sack)', 'Một mảng đếm chung; giữ lại dữ liệu của **con nặng**, xóa và thêm lại các con nhẹ', '`O(n log n)`'],
            ['Cái túi trên cây', '`dp[v][k]` với `k ≤ sz[v]`, gộp từng con, vòng lặp chỉ chạy tới kích thước thật', '`O(n²)`'],
          ],
        },
        {
          type: 'p',
          text: '**Sack**: con nặng là con có cây con lớn nhất. Một đỉnh chỉ bị "thêm lại" khi trên đường lên gốc nó nằm trong cây con nhẹ, mà đi lên qua cạnh nhẹ thì kích thước gấp đôi, nên tối đa `log n` lần. **Cái túi trên cây**: gộp hai phần kích thước `a` và `b` tốn `a·b`, đúng bằng số cặp đỉnh một bên một bên; mỗi cặp đỉnh chỉ được "ghép" một lần tại LCA của chúng, nên tổng không quá `n²`.',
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
          text: 'Lưu tập bằng con trỏ hoặc chỉ số rồi `swap`, đừng copy cả `set`. Với cái túi trên cây, vòng lặp phải chạy tới `sz` hiện tại chứ không phải tới `K` hay `n`, nếu không độ phức tạp vỡ thành `O(n³)`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Sau khi `swap`, tập của cha có thể là tập cũ của con: phải ghi đáp án của con **trước** khi gộp. Cây dạng đường thẳng dài `2·10^5` dễ tràn stack nếu DFS đệ quy; dùng thứ tự BFS như mã dưới đây.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đếm số màu khác nhau trong mọi cây con',
      source: `// Input: n, dòng c[1..n] là màu, rồi n-1 dòng "u v" là cạnh; gốc là 1
// Output: với mỗi đỉnh v, số màu khác nhau trong cây con gốc v
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<set<int>> S(n + 1);
    for (int v = 1; v <= n; v++) { int c; cin >> c; S[v].insert(c); }
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    // Thứ tự BFS từ gốc: cha luôn đứng trước con
    vector<int> order, par(n + 1, 0);
    order.push_back(1);
    par[1] = -1;
    for (int i = 0; i < (int)order.size(); i++) {
        int u = order[i];
        for (int v : adj[u])
            if (v != par[u]) { par[v] = u; order.push_back(v); }
    }
    vector<int> ans(n + 1);
    for (int i = n - 1; i >= 0; i--) {  // con được xử lý trước cha
        int v = order[i];
        ans[v] = S[v].size();  // mọi con đã gộp vào S[v]
        int p = par[v];
        if (p == -1) continue;
        if (S[v].size() > S[p].size()) swap(S[v], S[p]);  // O(1)
        for (int x : S[v]) S[p].insert(x);  // đổ tập nhỏ vào tập lớn
        S[v].clear();
    }
    for (int v = 1; v <= n; v++) cout << ans[v] << " ";
    cout << "\\n";
    return 0;
}
`,
      explain:
        'Mỗi màu bị chuyển tối đa `log n` lần, mỗi lần chèn `set` tốn `O(log n)`, tổng `O(n log² n)`. Điểm mấu chốt là `swap` để luôn duyệt tập nhỏ, và ghi `ans[v]` trước khi gộp lên cha.',
    },
  ],
};

export default content;
