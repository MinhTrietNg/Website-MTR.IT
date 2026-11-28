import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'virtual-tree',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Nhiều bài cho cây $n$ đỉnh và $q$ truy vấn. Mỗi truy vấn chỉ nêu một tập nhỏ gồm $k$ **đỉnh quan trọng**, và đề bảo đảm tổng các $k$ qua mọi truy vấn không quá cỡ $n$. Chạy quy hoạch động trên cả cây cho mỗi truy vấn tốn $O(n)$, tổng $O(n q)$, quá chậm khi $n$ và $q$ cùng cỡ $10^5$.',
        },
        {
          type: 'p',
          text: '**Cây ảo** (virtual tree, còn gọi là cây phụ trợ) chỉ giữ các đỉnh quan trọng, LCA của chúng và gốc. Mỗi đỉnh được nối với tổ tiên gần nhất cũng nằm trong cây ảo, nên một cạnh ảo thay cho cả một đoạn đường trên cây gốc. Quan hệ tổ tiên và LCA giữa các đỉnh được giữ nguyên, nên quy hoạch động trên cây ảo cho cùng đáp án với quy hoạch động trên cây gốc.',
        },
        {
          type: 'p',
          text: 'Không cần LCA của mọi cặp. Sắp các đỉnh quan trọng theo $\\mathit{tin}$ thành $a_1, a_2, \\ldots, a_k$. Với $i < j$, $\\operatorname{lca}(a_i, a_j)$ là đỉnh nông nhất trong các $\\operatorname{lca}(a_t, a_{t+1})$ với $i \\le t < j$. Vì vậy chỉ cần thêm LCA của $k - 1$ cặp kề nhau, và cây ảo có không quá $2k - 1$ đỉnh, cộng thêm gốc.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Tiền xử lý một lần trên cây gốc: DFS tính $\\mathit{tin}$, $\\mathit{tout}$ như bài Euler tour, và bảng nhảy nhị phân cho LCA. Đỉnh $u$ là tổ tiên của $v$ khi và chỉ khi $\\mathit{tin}[u] \\le \\mathit{tin}[v]$ và $\\mathit{tout}[v] \\le \\mathit{tout}[u]$.',
            'Với mỗi truy vấn, sắp $k$ đỉnh quan trọng theo $\\mathit{tin}$, thêm LCA của từng cặp kề nhau và thêm gốc. Sắp lại theo $\\mathit{tin}$ rồi bỏ các đỉnh trùng.',
            'Duyệt danh sách theo thứ tự đó, giữ một ngăn xếp các đỉnh trên đường từ gốc xuống. Gặp đỉnh $v$: rút đỉnh trên cùng ra cho tới khi nó là tổ tiên của $v$. Đỉnh trên cùng lúc này là cha của $v$ trong cây ảo. Sau đó đẩy $v$ vào.',
            'Chạy quy hoạch động trên cây ảo. Danh sách xếp theo $\\mathit{tin}$ nên cha luôn đứng trước con, và duyệt ngược danh sách là đi từ lá lên gốc. Cuối truy vấn chỉ xóa dữ liệu của các đỉnh trong danh sách.',
          ],
        },
        {
          type: 'p',
          text: 'Ví dụ: cây gốc 1 có các cạnh $(1, 2)$ nặng 5, $(1, 3)$ nặng 2, $(2, 4)$ nặng 4, $(2, 5)$ nặng 3, $(3, 6)$ nặng 7, $(3, 7)$ nặng 1. Bài toán: cắt các cạnh có tổng trọng số nhỏ nhất để không đỉnh quan trọng nào còn nối với gốc. Truy vấn là $\\{4, 5, 6\\}$.',
        },
        {
          type: 'p',
          text: 'Code mẫu cho $\\mathit{tin}[4] = 2$, $\\mathit{tin}[5] = 4$, $\\mathit{tin}[6] = 8$, nên thứ tự là 4, 5, 6. Thêm $\\operatorname{lca}(4, 5) = 2$, $\\operatorname{lca}(5, 6) = 1$ và gốc, được danh sách 1, 2, 4, 5, 6.',
        },
        {
          type: 'table',
          headers: ['Đỉnh xét', 'Rút khỏi ngăn xếp', 'Cha trong cây ảo', 'Ngăn xếp sau bước'],
          rows: [
            ['1', 'không', 'là gốc', '1'],
            ['2', 'không', '1', '1, 2'],
            ['4', 'không', '2', '1, 2, 4'],
            ['5', '4', '2', '1, 2, 5'],
            ['6', '5, 2', '1', '1, 6'],
          ],
        },
        {
          type: 'p',
          text: 'Gọi $\\mathit{mn}[v]$ là trọng số cạnh nhẹ nhất trên đường từ gốc xuống $v$. Gọi $\\mathit{dp}[v]$ là chi phí nhỏ nhất để tách mọi đỉnh quan trọng trong cây con của $v$ khỏi gốc. Đỉnh quan trọng có $\\mathit{dp}[v] = \\mathit{mn}[v]$. Đỉnh còn lại chọn giữa cắt một cạnh phía trên và tách riêng từng con $c$ trong cây ảo:',
        },
        {
          type: 'math',
          tex: '\\mathit{dp}[v] = \\min\\Big(\\mathit{mn}[v],\\ \\sum_{c} \\mathit{dp}[c]\\Big)',
          caption: 'đỉnh v không quan trọng',
        },
        {
          type: 'p',
          text: 'Ở ví dụ, $\\mathit{mn}[2] = 5$, $\\mathit{mn}[4] = 4$, $\\mathit{mn}[5] = 3$, $\\mathit{mn}[6] = 2$. Duyệt ngược: $\\mathit{dp}[6] = 2$, $\\mathit{dp}[5] = 3$, $\\mathit{dp}[4] = 4$, $\\mathit{dp}[2] = \\min(5, 4 + 3) = 5$. Đáp án là tổng $\\mathit{dp}$ các con của gốc: $5 + 2 = 7$, tức cắt hai cạnh $(1, 2)$ và $(1, 3)$. Nếu hai con cùng chọn một cạnh nằm trên $v$ thì tổng của chúng không nhỏ hơn $\\mathit{mn}[v]$, nên phép $\\min$ không bao giờ chọn phương án bị đếm trùng.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Dấu hiệu nhận ra',
          text: 'Đề cho tổng $k$ qua mọi truy vấn bị chặn, và một truy vấn đơn lẻ giải được bằng quy hoạch động $O(n)$ trên cả cây. Khi đó dựng cây ảo rồi chạy lại đúng quy hoạch động ấy. Thông tin của cạnh ảo, như độ dài hay cạnh nhẹ nhất, lấy từ giá trị tính sẵn trên đường từ gốc, ví dụ $\\mathit{dep}[v] - \\mathit{dep}[u]$.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Xóa cả mảng sau mỗi truy vấn tốn $O(n)$, cộng lại thành $O(n q)$; chỉ xóa các đỉnh trong danh sách. Phải bỏ đỉnh trùng sau khi thêm LCA, nếu không một đỉnh bị xử lý hai lần. Đỉnh LCA thêm vào không phải đỉnh quan trọng, nên cần mảng đánh dấu riêng. Tổng trọng số có thể vượt $2^{31}$, dùng `long long`.',
        },
        {
          type: 'p',
          text: 'Cây đường thẳng với $n$ cỡ $2.5 \\cdot 10^5$ làm DFS đệ quy sâu bằng $n$, dễ tràn stack. Code mẫu viết DFS bằng ngăn xếp tường minh. Phần dựng cây ảo chỉ dùng mảng và vòng lặp nên không có rủi ro này.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Cắt mọi đỉnh quan trọng khỏi gốc với chi phí nhỏ nhất',
      source: `// Input: n, tiếp theo n-1 dòng "u v w" (cạnh nặng w của cây, đỉnh từ 1, gốc 1)
//   rồi q; mỗi truy vấn: k và k đỉnh quan trọng khác nhau, khác đỉnh 1
// Output: mỗi truy vấn in tổng trọng số nhỏ nhất của các cạnh cần cắt
//   để không đỉnh quan trọng nào còn nối với gốc 1
#include <bits/stdc++.h>
using namespace std;

const int N = 250005, LOG = 18;
const long long INF = LLONG_MAX / 4;
int n, q, timer_ = 0;
vector<pair<int, int>> adj[N];
int up[LOG][N], dep[N], tin[N], tout[N], it[N];
long long mn[N];       // cạnh nhẹ nhất trên đường từ gốc 1 xuống v
long long acc[N];      // tổng dp các con trong cây ảo
bool isKey[N];

bool isAnc(int u, int v) { return tin[u] <= tin[v] && tout[v] <= tout[u]; }

int lca(int u, int v) {
    if (isAnc(u, v)) return u;
    if (isAnc(v, u)) return v;
    for (int k = LOG - 1; k >= 0; k--)
        if (!isAnc(up[k][u], v)) u = up[k][u];
    return up[0][u];
}

void dfs() { // DFS không đệ quy, duyệt con theo thứ tự trong adj
    vector<int> st = {1};
    up[0][1] = 1;
    mn[1] = INF;
    tin[1] = timer_++;
    while (!st.empty()) {
        int u = st.back();
        if (it[u] < (int)adj[u].size()) {
            auto [v, w] = adj[u][it[u]++];
            if (v == up[0][u]) continue;
            up[0][v] = u;
            dep[v] = dep[u] + 1;
            mn[v] = min(mn[u], (long long)w);
            tin[v] = timer_++;
            st.push_back(v);
        } else {
            tout[u] = timer_++;
            st.pop_back();
        }
    }
    for (int k = 1; k < LOG; k++)
        for (int v = 1; v <= n; v++) up[k][v] = up[k - 1][up[k - 1][v]];
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n;
    for (int i = 1; i < n; i++) {
        int u, v, w;
        cin >> u >> v >> w;
        adj[u].push_back({v, w});
        adj[v].push_back({u, w});
    }
    dfs();
    auto byTin = [](int a, int b) { return tin[a] < tin[b]; };
    cin >> q;
    while (q--) {
        int k;
        cin >> k;
        vector<int> a(k);
        for (int& x : a) { cin >> x; isKey[x] = true; }
        sort(a.begin(), a.end(), byTin);
        for (int i = 0; i + 1 < k; i++) a.push_back(lca(a[i], a[i + 1]));
        a.push_back(1); // luôn có gốc
        sort(a.begin(), a.end(), byTin);
        a.erase(unique(a.begin(), a.end()), a.end());
        // dựng cây ảo bằng ngăn xếp: đỉnh trên cùng là tổ tiên gần nhất đã thấy
        int m = a.size();
        vector<int> par(m, -1), st = {0};
        for (int i = 1; i < m; i++) {
            while (!isAnc(a[st.back()], a[i])) st.pop_back();
            par[i] = st.back();
            st.push_back(i);
        }
        // quy hoạch động từ dưới lên: duyệt ngược thứ tự tin
        for (int i = m - 1; i >= 1; i--) {
            int v = a[i];
            long long dp = isKey[v] ? mn[v] : min(mn[v], acc[v]);
            acc[a[par[i]]] += dp;
        }
        cout << acc[1] << "\\n";
        for (int v : a) { acc[v] = 0; isKey[v] = false; } // chỉ xóa đỉnh đã dùng
    }
    return 0;
}
`,
      explain:
        'Tiền xử lý DFS và bảng nhảy nhị phân mất $O(n \\log n)$. Mỗi truy vấn sắp $O(k)$ đỉnh, gọi $k - 1$ lần LCA rồi duyệt ngăn xếp, tổng $O(k \\log n)$. Gọi $S$ là tổng các $k$, cả bài chạy trong $O((n + S) \\log n)$. Ngăn xếp chứa chỉ số trong danh sách nên `par[i]` trỏ thẳng tới vị trí của cha.',
    },
  ],
};

export default content;
