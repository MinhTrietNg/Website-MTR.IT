import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'rerooting-dp',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Nhiều bài hỏi một đại lượng với từng đỉnh làm gốc, chẳng hạn tổng khoảng cách từ $v$ tới mọi đỉnh, hay khoảng cách từ $v$ tới đỉnh xa nhất. Chạy DFS từ từng gốc mất $O(n^2)$. **Quy hoạch động đổi gốc (rerooting)** làm việc này trong $O(n)$ bằng hai lượt duyệt.',
        },
        {
          type: 'p',
          text: 'Lượt xuôi đi từ con lên cha: cố định gốc 1 và tính $\\mathit{down}[u]$ chỉ dựa vào cây con của $u$. Lượt ngược đi từ cha xuống con. Khi đã có đáp án đầy đủ của $u$, ta dời gốc từ $u$ sang con $v$ và chỉ sửa phần thay đổi để được đáp án của $v$.',
        },
        {
          type: 'p',
          text: 'Ví dụ tổng khoảng cách trên đường thẳng gồm hai cạnh $(1, 2)$ và $(2, 3)$, gốc 1: $\\mathit{ans}[1] = 1 + 2 = 3$. Khi dời gốc sang 2, hai đỉnh 2 và 3 của cây con gốc 2 (có $\\mathit{sz}[2] = 2$) cùng lại gần thêm 1. Còn $n - \\mathit{sz}[2] = 1$ đỉnh, là đỉnh 1, xa thêm 1. Vậy $\\mathit{ans}[2] = 3 - 2 + 1 = 2$.',
        },
        {
          type: 'p',
          text: 'Công thức chung khi dời gốc từ $u$ sang con $v$, với $\\mathit{sz}[v]$ là số đỉnh của cây con gốc $v$:',
        },
        {
          type: 'math',
          tex: '\\mathit{ans}[v] = \\mathit{ans}[u] - \\mathit{sz}[v] + (n - \\mathit{sz}[v])',
          caption: 'Dời gốc từ u sang v',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Lượt xuôi từ gốc 1: với mỗi đỉnh $u$, tính số đỉnh $\\mathit{sz}[u]$ và độ cao $h[u]$ của cây con gốc $u$. Tính thêm $\\mathit{down}[u]$ là tổng khoảng cách từ $u$ tới các đỉnh trong cây con. Với $c$ chạy qua các con của $u$, $\\mathit{down}[u]$ là tổng các $\\mathit{down}[c] + \\mathit{sz}[c]$, còn $h[u]$ là giá trị lớn nhất của $h[c] + 1$; lá có $h = 0$.',
            'Đặt $\\mathit{ans}[1] = \\mathit{down}[1]$ và $\\mathit{up}[1] = 0$. Ở đây $\\mathit{up}[v]$ là độ dài đường dài nhất từ $v$ đi ra ngoài cây con của $v$, tức bước đầu tiên đi lên cha.',
            'Lượt ngược: với đỉnh $u$ có các con $c[0..k-1]$, dựng $\\mathit{pre}[i]$ là giá trị lớn nhất của $h[c[j]] + 1$ với $j < i$, và $\\mathit{suf}[i]$ là giá trị lớn nhất với $j \\ge i$. Khi không có $j$ nào thì lấy 0, ứng với đường dừng ngay tại $u$.',
            'Với con $v = c[i]$, tính $\\mathit{ans}[v]$ theo công thức dời gốc và $\\mathit{up}[v] = 1 + \\max(\\mathit{up}[u], \\mathit{pre}[i], \\mathit{suf}[i+1])$. Nhờ hai mảng tiền tố và hậu tố, ta loại đúng con $v$ ra mà không phải duyệt lại các con khác.',
            'Đỉnh xa nhất tính từ $v$ cách $v$ một khoảng $\\max(h[v], \\mathit{up}[v])$.',
          ],
        },
        {
          type: 'p',
          text: 'Bảng dưới chạy tay trên cây có các cạnh $(1, 2)$, $(1, 3)$, $(1, 4)$, $(4, 5)$ và gốc 1.',
        },
        {
          type: 'table',
          headers: ['Đỉnh', '$\\mathit{sz}$', '$h$', '$\\mathit{up}$', 'Tổng khoảng cách', 'Xa nhất'],
          rows: [
            ['1 (gốc)', '5', '2', '0', '5', '2'],
            ['2', '1', '0', '$1 + \\max(0,\\ h[3] + 1,\\ h[4] + 1) = 3$', '$5 - 1 + 4 = 8$', '3'],
            ['3', '1', '0', '$1 + \\max(0,\\ h[2] + 1,\\ h[4] + 1) = 3$', '$5 - 1 + 4 = 8$', '3'],
            ['4', '2', '1', '$1 + \\max(0,\\ h[2] + 1,\\ h[3] + 1) = 2$', '$5 - 2 + 3 = 6$', '2'],
            ['5', '1', '0', '$1 + \\max(\\mathit{up}[4], 0) = 3$', '$6 - 1 + 4 = 9$', '3'],
          ],
        },
        {
          type: 'p',
          text: 'Kiểm tra lại đỉnh 5: khoảng cách tới các đỉnh còn lại là 1, 2, 3, 3, tổng bằng 9 và xa nhất là 3.',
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
          text: 'Lấy thứ tự duyệt bằng BFS hoặc stack một lần; lượt xuôi chạy theo thứ tự ngược lại, lượt ngược chạy theo đúng thứ tự đó. Cách này không dùng đệ quy nên không lo tràn stack khi cây là một đường dài. Với phép max, có thể thay hai mảng tiền tố, hậu tố bằng việc lưu hai giá trị lớn nhất. Tuy vậy, tiền tố và hậu tố dùng được cho mọi phép gộp, kể cả phép không có nghịch đảo.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Tổng khoảng cách có thể lên tới cỡ $n^2/2$, nên phải dùng `long long`. Khi tính $\\mathit{up}[v]$ cần giá trị đã có của cha là $\\mathit{up}[u]$, nên lượt ngược phải đi từ gốc xuống. Đừng quên số 0 trong $\\max$, vì đường có thể dừng ngay tại $u$.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Tổng khoảng cách và đỉnh xa nhất cho mọi gốc',
      source: `// Input: n, tiếp theo n-1 dòng "u v" (cạnh của cây, đỉnh từ 1)
// Output: với mỗi đỉnh v: tổng khoảng cách tới mọi đỉnh và khoảng cách xa nhất
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<vector<int>> adj(n + 1);
    for (int i = 1; i < n; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    vector<int> par(n + 1, 0), order, sz(n + 1, 1), h(n + 1, 0), up(n + 1, 0);
    vector<long long> down(n + 1, 0), ans(n + 1, 0);
    order.push_back(1);
    for (int i = 0; i < (int)order.size(); i++) { // thứ tự BFS từ gốc 1
        int u = order[i];
        for (int v : adj[u])
            if (v != par[u]) { par[v] = u; order.push_back(v); }
    }
    for (int i = n - 1; i > 0; i--) { // lượt xuôi: con lên cha
        int v = order[i], u = par[v];
        sz[u] += sz[v];
        down[u] += down[v] + sz[v];
        h[u] = max(h[u], h[v] + 1);
    }
    ans[1] = down[1];
    for (int u : order) { // lượt ngược: cha xuống con
        vector<int> ch;
        for (int v : adj[u]) if (v != par[u]) ch.push_back(v);
        int k = ch.size();
        vector<int> pre(k + 1, 0), suf(k + 1, 0);
        for (int i = 0; i < k; i++) pre[i + 1] = max(pre[i], h[ch[i]] + 1);
        for (int i = k - 1; i >= 0; i--) suf[i] = max(suf[i + 1], h[ch[i]] + 1);
        for (int i = 0; i < k; i++) {
            int v = ch[i];
            ans[v] = ans[u] - sz[v] + (n - sz[v]); // dời gốc từ u sang v
            up[v] = 1 + max(up[u], max(pre[i], suf[i + 1])); // bỏ riêng con v
        }
    }
    for (int v = 1; v <= n; v++)
        cout << ans[v] << " " << max(h[v], up[v]) << "\\n";
    return 0;
}
`,
      explain:
        'Mỗi cạnh được xét một số lần không đổi, nên thời gian và bộ nhớ đều là $O(n)$. Code dùng thứ tự BFS thay cho đệ quy, và dùng `long long` cho tổng khoảng cách.',
    },
  ],
};

export default content;
