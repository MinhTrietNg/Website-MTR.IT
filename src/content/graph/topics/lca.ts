import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'lca',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Trên cây có gốc, **tổ tiên chung gần nhất (Lowest Common Ancestor, LCA)** của $u$ và $v$ là tổ tiên chung sâu nhất của hai đỉnh. LCA giúp tính khoảng cách giữa hai đỉnh. Gọi $d[u]$ là độ sâu của $u$ và $w$ là LCA của $u$, $v$; khi đó $\\operatorname{dist}(u, v) = d[u] + d[v] - 2d[w]$.',
        },
        {
          type: 'p',
          text: 'Kỹ thuật **nhảy nhị phân (binary lifting)** lưu $\\mathit{up}[k][u]$ là tổ tiên cách $u$ đúng $2^k$ bước. Muốn nhảy $x$ bước, tách $x$ thành tổng các lũy thừa của 2. Để tìm LCA, ta đưa hai đỉnh về cùng độ sâu, rồi cho cả hai cùng nhảy lên những bước lớn nhất mà vẫn chưa gặp nhau.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'DFS hoặc BFS từ gốc để tính độ sâu $d[u]$ và $\\mathit{up}[0][u]$, tức cha trực tiếp của $u$. Cha của gốc là chính gốc.',
            'Tính $\\mathit{up}[k][u] = \\mathit{up}[k-1][\\mathit{up}[k-1][u]]$ với $k$ từ 1 đến `LOG - 1`: nhảy $2^k$ bước là nhảy $2^{k-1}$ bước hai lần.',
            'Truy vấn LCA của $u$ và $v$: giả sử $d[u] \\ge d[v]$, nhảy $u$ lên $d[u] - d[v]$ bước.',
            'Nếu lúc này $u = v$ thì trả về $u$. Ngược lại, xét $k$ từ lớn đến nhỏ: nếu $\\mathit{up}[k][u] \\ne \\mathit{up}[k][v]$ thì cho cả hai nhảy lên $2^k$ bước.',
            'Kết quả là $\\mathit{up}[0][u]$.',
          ],
        },
        {
          type: 'p',
          text: 'Bước nhảy không dài quá độ sâu, mà độ sâu nhỏ hơn $n$, nên bảng $\\mathit{up}$ chỉ cần khoảng $\\log n$ hàng (cơ số 2), tức 17 hàng khi $n = 10^5$. Vì vậy tiền xử lý mất $O(n \\log n)$, mỗi truy vấn mất $O(\\log n)$.',
        },
      ],
    },
    {
      heading: 'Nâng cao: LCA O(1) mỗi truy vấn và cộng trên đường đi',
      blocks: [
        {
          type: 'p',
          text: 'Khi số truy vấn lên tới cỡ $10^6$ đến $10^7$, mỗi truy vấn $O(\\log n)$ kèm truy cập bộ nhớ ngẫu nhiên trên bảng $\\mathit{up}$ dễ quá thời gian. Cách khắc phục là đưa LCA về bài **RMQ (min trên đoạn)** rồi trả lời bằng sparse table trong $O(1)$.',
        },
        {
          type: 'steps',
          items: [
            'DFS (viết bằng stack) đánh số thứ tự thăm $\\mathit{tin}[u]$ từ 0 và đặt $\\mathit{ord}[\\mathit{tin}[u]] = u$.',
            'Xét $u \\ne v$ với $\\mathit{tin}[u] < \\mathit{tin}[v]$. Trong các đỉnh có thứ tự thăm thuộc nửa khoảng $(\\mathit{tin}[u], \\mathit{tin}[v]]$, lấy đỉnh $w$ có độ sâu nhỏ nhất. Khi đó LCA của $u$ và $v$ là $\\mathit{par}[w]$.',
            'Dựng sparse table trên mảng $\\mathit{ord}$, so sánh hai đỉnh theo độ sâu $d$. Tiền xử lý mất $O(n \\log n)$, mỗi truy vấn mất $O(1)$.',
          ],
        },
        {
          type: 'callout',
          tone: 'info',
          title: 'Vì sao đúng',
          text: 'Nếu $u$ là tổ tiên của $v$, mọi đỉnh trong nửa khoảng $(\\mathit{tin}[u], \\mathit{tin}[v]]$ nằm trong cây con của $u$, và nửa khoảng chứa con của $u$ trên đường xuống $v$. Vậy đỉnh nông nhất có độ sâu $d[u] + 1$, tức là một con của $u$ (không nhất thiết là con chứa $v$), và cha của nó luôn là $u$. Nếu không, gọi $\\ell$ là LCA của $u$, $v$ và $c$ là con của $\\ell$ chứa $v$. Khi đó $\\mathit{tin}[c]$ nằm trong nửa khoảng, còn $\\ell$ và tổ tiên của nó thì không, nên đỉnh nông nhất có độ sâu $d[\\ell] + 1$ và cha của nó là $\\ell$.',
        },
        {
          type: 'p',
          text: '**Cộng trên đường đi (mảng hiệu trên cây)**: bài cần cộng $x$ cho mọi đỉnh trên đường từ $u$ tới $v$, và chỉ hỏi kết quả sau cùng. Đặt $w$ là LCA của $u$ và $v$, rồi chạy `cnt[u] += x`, `cnt[v] += x`, `cnt[w] -= x` và `cnt[par[w]] -= x`; bỏ câu lệnh cuối nếu $w$ là gốc. Sau đó duyệt ngược thứ tự BFS và chạy `cnt[par[u]] += cnt[u]` để cộng dồn từ lá lên gốc. Giá trị của mỗi đỉnh là tổng mảng `cnt` trên cây con của nó, và bài Counting Paths giải đúng theo cách này.',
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
          text: 'Chọn `LOG = 18` cho $n \\le 2 \\cdot 10^5$, vì $2^{18} > 2 \\cdot 10^5$. Tính cha và độ sâu bằng BFS thì tránh được tràn stack trên cây dạng đường thẳng.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Gán `up[0][root] = root` như code mẫu thứ nhất. Để 0 thì bước nhảy rơi ra ngoài cây, chỉ chấp nhận được khi đỉnh 0 không thuộc cây và làm lính canh. Ở bước nhảy đồng thời, duyệt $k$ từ lớn xuống nhỏ. Khoảng cách có trọng số thì dùng `long long`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'LCA bằng nhảy nhị phân',
      source: `// Input: n q, n-1 dòng "u v" (cạnh của cây, gốc là 1), rồi q dòng "u v"
// Output: với mỗi truy vấn in LCA(u, v) và khoảng cách (số cạnh) giữa u, v
#include <bits/stdc++.h>
using namespace std;

const int N = 200005, LOG = 18;
int n, q;
vector<int> adj[N];
int up[LOG][N], d[N];

int lca(int u, int v) {
    if (d[u] < d[v]) swap(u, v);
    int diff = d[u] - d[v];
    for (int k = 0; k < LOG; k++)
        if (diff >> k & 1) u = up[k][u];        // đưa u lên cùng độ sâu
    if (u == v) return u;
    for (int k = LOG - 1; k >= 0; k--)          // nhảy từ bước lớn xuống nhỏ
        if (up[k][u] != up[k][v]) u = up[k][u], v = up[k][v];
    return up[0][u];
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> q;
    for (int i = 0; i < n - 1; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    vector<int> order = {1};                    // BFS từ gốc, tránh đệ quy sâu
    vector<bool> vis(n + 1, false);
    vis[1] = true; up[0][1] = 1; d[1] = 0;
    for (int i = 0; i < (int)order.size(); i++) {
        int u = order[i];
        for (int v : adj[u]) if (!vis[v]) {
            vis[v] = true; up[0][v] = u; d[v] = d[u] + 1;
            order.push_back(v);
        }
    }
    for (int k = 1; k < LOG; k++)
        for (int u = 1; u <= n; u++) up[k][u] = up[k - 1][up[k - 1][u]];
    while (q--) {
        int u, v;
        cin >> u >> v;
        int w = lca(u, v);
        cout << w << " " << d[u] + d[v] - 2 * d[w] << "\\n";
    }
    return 0;
}
`,
      explain:
        'Tiền xử lý mất $O(n \\log n)$, mỗi truy vấn mất $O(\\log n)$. Nhớ gán cha của gốc là chính nó.',
    },
    {
      title: 'LCA O(1) mỗi truy vấn bằng thứ tự DFS và sparse table',
      source: `// Input: n q, n-1 dòng "u v" (cây, gốc là 1), rồi q dòng "u v"
// Output: lca(u, v) cho mỗi truy vấn. Tiền xử lý O(n log n), truy vấn O(1)
#include <bits/stdc++.h>
using namespace std;

const int N = 200005, LOG = 18;
int n, q, timer_ = 0;
vector<int> adj[N];
int par[N], d[N], tin[N], ord_[N], lg[N];
int st[LOG][N]; // st[k][i]: đỉnh nông nhất trong ord_[i .. i + 2^k - 1]

int shallower(int a, int b) { return d[a] < d[b] ? a : b; }

int lca(int u, int v) {
    if (u == v) return u;
    int l = tin[u], r = tin[v];
    if (l > r) swap(l, r);
    l++;                                  // xét đoạn (tin[u], tin[v]]
    int k = lg[r - l + 1];
    return par[shallower(st[k][l], st[k][r - (1 << k) + 1])];
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> q;
    for (int i = 0; i < n - 1; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    vector<int> stk = {1};                // DFS bằng stack: không tràn stack
    par[1] = 0; d[1] = 0;
    while (!stk.empty()) {
        int u = stk.back(); stk.pop_back();
        tin[u] = timer_; ord_[timer_++] = u;
        for (int v : adj[u]) if (v != par[u]) {
            par[v] = u; d[v] = d[u] + 1;
            stk.push_back(v);
        }
    }
    lg[1] = 0;
    for (int i = 2; i <= n; i++) lg[i] = lg[i / 2] + 1;
    for (int i = 0; i < n; i++) st[0][i] = ord_[i];
    for (int k = 1; (1 << k) <= n; k++)
        for (int i = 0; i + (1 << k) <= n; i++)
            st[k][i] = shallower(st[k - 1][i], st[k - 1][i + (1 << (k - 1))]);
    while (q--) {
        int u, v;
        cin >> u >> v;
        cout << lca(u, v) << "\\n";
    }
    return 0;
}
`,
      explain:
        'Thứ tự thăm bằng stack vẫn là một thứ tự DFS hợp lệ. Lấy $u$ ra thì cả cây con của $u$ được thăm xong trước các đỉnh nằm dưới trong stack, nên mỗi cây con là một đoạn $\\mathit{tin}$ liên tiếp. Tiền xử lý mất $O(n \\log n)$, mỗi truy vấn mất $O(1)$ và không có vòng nhảy nào. Cách này hợp khi số truy vấn lên tới $10^7$; khi đó phải đọc dữ liệu nhanh, hoặc đề sinh truy vấn bằng công thức.',
    },
  ],
};

export default content;
