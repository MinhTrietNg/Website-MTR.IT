import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'small-to-large',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Nhiều bài hỏi về mọi cây con, chẳng hạn mỗi cây con có bao nhiêu màu khác nhau, hay màu nào xuất hiện nhiều nhất. Cách thẳng là dựng lại một `set` cho từng đỉnh, tốn $O(n^2)$. Kỹ thuật **gộp nhỏ vào lớn** chỉ sửa một điểm: khi gộp tập của con vào tập của cha, luôn đổ tập nhỏ hơn vào tập lớn hơn.',
        },
        {
          type: 'p',
          text: 'Xét một phần tử bất kỳ: mỗi lần bị chuyển, nó nằm ở tập nhỏ hơn, nên tập mới chứa nó lớn ít nhất gấp đôi tập cũ. Kích thước tập không vượt quá $n$, nên mỗi phần tử bị chuyển tối đa $\\log n$ lần. Con số này bằng số lần nhân đôi từ 1 lên tới $n$, chỉ 17 lần khi $n = 10^5$. Tổng cộng có $O(n \\log n)$ lần chèn, nhân thêm $\\log n$ nếu dùng `set`.',
        },
        {
          type: 'p',
          text: 'Ví dụ: cây gốc 1 có hai con là 2 và 3, đỉnh 3 có hai con là 4 và 5. Màu của các đỉnh từ 1 đến 5 lần lượt là 2, 3, 2, 2, 1. Tập của đỉnh 3 là $\\{2, 1\\}$, tập của đỉnh 2 là $\\{3\\}$. Gộp $\\{3\\}$ vào $\\{2, 1\\}$, đổi chỗ hai tập nếu cần, được $\\{1, 2, 3\\}$, nên cây con gốc 1 có 3 màu.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Duyệt các đỉnh theo thứ tự con trước cha, ví dụ ngược thứ tự BFS.',
            'Khi tới đỉnh $v$, mọi con của $v$ đã được gộp xong vào $S[v]$. Ghi đáp án của $v$ ngay lúc này.',
            'Gộp $S[v]$ vào $S[\\mathit{par}[v]]$. Nếu $S[v]$ lớn hơn thì `swap` hai tập trước, vì `swap` của `set` chỉ tốn $O(1)$. Sau đó chèn từng phần tử của tập nhỏ vào tập lớn.',
          ],
        },
        {
          type: 'table',
          headers: ['Kỹ thuật', 'Cách làm', 'Độ phức tạp'],
          rows: [
            ['Gộp nhỏ vào lớn', 'Mỗi đỉnh giữ một `set` hoặc `map`, đổ tập nhỏ vào tập lớn', '$O(n \\log^2 n)$ với `set`'],
            ['DSU on tree (Sack)', 'Một mảng đếm chung; giữ lại dữ liệu của con nặng, xóa rồi thêm lại các con nhẹ', '$O(n \\log n)$'],
            ['Cái túi trên cây', '$\\mathit{dp}[v][k]$ với $k \\le \\mathit{sz}[v]$, gộp từng con, vòng lặp chỉ chạy tới kích thước thật', '$O(n^2)$'],
          ],
        },
        {
          type: 'p',
          text: 'Trong Sack, **con nặng** là con có cây con lớn nhất. Một đỉnh chỉ bị thêm lại khi nó nằm trong cây con của một con nhẹ trên đường lên gốc. Mỗi lần đi lên qua một cạnh nhẹ, kích thước cây con tăng ít nhất gấp đôi, nên mỗi đỉnh bị thêm lại tối đa $\\log n$ lần.',
        },
        {
          type: 'p',
          text: 'Trong cái túi trên cây, gộp hai phần có kích thước $a$ và $b$ tốn $a b$ phép tính, đúng bằng số cặp đỉnh có một đỉnh ở mỗi phần. Mỗi cặp đỉnh chỉ được ghép một lần, tại LCA của chúng, nên tổng số phép tính không vượt quá $n^2$.',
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
          text: 'Lưu tập bằng con trỏ hoặc chỉ số rồi `swap`, không copy cả `set`. Với cái túi trên cây, vòng lặp phải chạy tới $\\mathit{sz}$ hiện tại chứ không chạy tới $K$ hay $n$; nếu không, độ phức tạp tăng thành $O(n^3)$.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Sau khi `swap`, tập của cha có thể là tập cũ của con, nên phải ghi đáp án của con trước khi gộp. Cây dạng đường thẳng có $2 \\cdot 10^5$ đỉnh dễ làm tràn stack nếu DFS đệ quy; khi đó dùng thứ tự BFS như code mẫu bên dưới.',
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
        'Mỗi màu bị chuyển tối đa $\\log n$ lần, mỗi lần chèn vào `set` tốn $O(\\log n)$, nên tổng là $O(n \\log^2 n)$. Hai chỗ cần làm đúng: `swap` để luôn duyệt tập nhỏ, và ghi `ans[v]` trước khi gộp lên cha.',
    },
  ],
};

export default content;
