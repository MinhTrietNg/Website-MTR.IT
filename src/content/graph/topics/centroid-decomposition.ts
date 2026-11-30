import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'centroid-decomposition',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Trọng tâm (centroid)** của cây $n$ đỉnh là đỉnh mà khi xóa nó đi, mỗi mảnh còn lại có không quá $n/2$ đỉnh. Cây nào cũng có ít nhất một trọng tâm.',
        },
        {
          type: 'p',
          text: 'Phân rã trọng tâm làm như sau: tìm trọng tâm $c$, xử lý mọi đường đi qua $c$, xóa $c$ rồi làm lại trên từng mảnh. Mỗi lần xuống một tầng, kích thước mảnh giảm ít nhất một nửa, nên chỉ có khoảng $\\log n$ tầng (logarit cơ số 2), chừng 17 tầng khi $n = 10^5$. Mỗi đỉnh nằm trong $O(\\log n)$ mảnh, nên tổng công việc thường là $O(n \\log n)$.',
        },
        {
          type: 'p',
          text: 'Xét đường đi giữa hai đỉnh $u$ và $v$. Trong các đỉnh trên đường này, có đúng một đỉnh được chọn làm trọng tâm sớm nhất, và đường được xử lý tại trọng tâm đó. Vì vậy mỗi cặp đỉnh được đếm đúng một lần. Ví dụ với cây đường thẳng 1, 2, 3, 4, 5: trọng tâm là 3, hai mảnh $\\{1, 2\\}$ và $\\{4, 5\\}$ đều có 2 đỉnh, không vượt quá $5/2$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Tính $\\mathit{sz}$ của mảnh hiện tại, bỏ qua các đỉnh đã xóa. Cách làm: BFS từ gốc mảnh để lấy thứ tự duyệt, rồi duyệt ngược để mỗi đỉnh cộng $\\mathit{sz}$ của các con. Gọi $\\mathit{total}$ là $\\mathit{sz}$ của gốc mảnh.',
            'Tìm trọng tâm: bắt đầu từ gốc mảnh, nếu có con $v$ với $2 \\cdot \\mathit{sz}[v] > \\mathit{total}$ thì đi xuống $v$. Khi không còn con nào như vậy, đỉnh đang đứng là trọng tâm.',
            'Đếm cặp có khoảng cách đúng $K$ qua trọng tâm $c$: khởi tạo $\\mathit{cnt}[0] = 1$ cho chính $c$. Duyệt lần lượt từng nhánh con và lấy danh sách độ sâu $d$ của nhánh đó. Với mỗi $d$, cộng $\\mathit{cnt}[K - d]$, tức số đỉnh có độ sâu $K - d$ ở các nhánh trước. Xong một nhánh mới thêm các độ sâu của nó vào $\\mathit{cnt}$.',
            'Xóa các ô $\\mathit{cnt}$ đã dùng, đánh dấu $c$ đã xóa, rồi gọi đệ quy cho từng mảnh còn lại.',
          ],
        },
        {
          type: 'table',
          headers: ['Bài toán', 'Việc tại trọng tâm', 'Độ phức tạp'],
          rows: [
            ['Đếm cặp có khoảng cách đúng $K$', 'Ghép độ sâu từ các nhánh khác nhau bằng mảng $\\mathit{cnt}$', '$O(n \\log n)$'],
            ['Đếm cặp có khoảng cách không quá $K$', 'Sắp xếp độ sâu, dùng hai con trỏ, rồi trừ các cặp nằm cùng nhánh', '$O(n \\log^2 n)$'],
            ['Tô màu đỉnh, hỏi đỉnh đã tô gần nhất', 'Lưu $\\mathit{best}[c]$ là khoảng cách nhỏ nhất từ $c$ tới một đỉnh đã tô trong mảnh của $c$; truy vấn đi qua các tổ tiên trên cây trọng tâm', '$O(\\log n)$ mỗi thao tác, khi đã lưu sẵn khoảng cách'],
          ],
        },
        {
          type: 'p',
          text: 'Với bài tô màu, gọi $\\operatorname{dist}(c, v)$ là khoảng cách giữa hai đỉnh $c$ và $v$. Khi tô đỉnh $v$, ta đi qua mọi tổ tiên $c$ của $v$ trên cây trọng tâm và thay $\\mathit{best}[c]$ bằng $\\min(\\mathit{best}[c], \\operatorname{dist}(c, v))$. Khi hỏi đỉnh $v$, ta lấy giá trị nhỏ nhất của $\\mathit{best}[c] + \\operatorname{dist}(c, v)$ trên cùng các tổ tiên đó. Đỉnh $v$ chỉ có $O(\\log n)$ tổ tiên nên mỗi thao tác tốn $O(\\log n)$.',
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
          text: 'Luôn tính lại $\\mathit{sz}$ cho từng mảnh trước khi tìm trọng tâm, vì $\\mathit{sz}$ cũ là của cây lớn hơn. Khi đếm cặp, chỉ ghép nhánh mới với các nhánh đã duyệt thì sẽ không đếm cặp nằm cùng một nhánh. Dừng BFS thu độ sâu khi $d = K$ để tiết kiệm thời gian.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Chỉ xóa về 0 **những ô của mảng `cnt` đã dùng**; xóa cả mảng ở mỗi trọng tâm sẽ thành $O(n^2)$. Số cặp có thể tới $n(n-1)/2$, nên dùng `long long`. Mọi DFS đều phải bỏ qua đỉnh đã đánh dấu `removed_`.',
        },
        {
          type: 'p',
          text: 'Viết `findCentroid` hay `collect` bằng DFS đệ quy thì cây đường thẳng cho độ sâu bằng $n$, với stack 1 MB chừng $n = 4 \\cdot 10^4$ đã có thể tràn. Vì vậy cả hai code mẫu đều duyệt bằng BFS như ở bài HLD: lấy thứ tự duyệt, rồi duyệt ngược để tính kích thước. Riêng hàm `decompose` vẫn đệ quy nhưng an toàn. Mỗi lần gọi sâu thêm thì mảnh nhỏ đi ít nhất một nửa, nên độ sâu không quá $\\log_2 n + 1$, khoảng 18 khi $n = 2 \\cdot 10^5$.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đếm số cặp đỉnh có khoảng cách đúng K',
      source: `// Input: n K, tiếp theo n-1 dòng "u v" (cạnh của cây, đỉnh từ 1)
// Output: số cặp đỉnh không thứ tự có khoảng cách đúng K
// Các hàm duyệt cây dùng BFS nên không tràn stack trên cây đường thẳng.
#include <bits/stdc++.h>
using namespace std;

const int N = 200005;
int n, K;
vector<int> adj[N];
bool removed_[N];
int sz[N], par_[N], dep[N];
long long cnt[N], ans = 0;

// BFS trong mảnh chứa r (bỏ qua đỉnh removed_), trả về thứ tự duyệt
vector<int> bfsOrder(int r) {
    vector<int> order = {r};
    par_[r] = 0;
    for (size_t i = 0; i < order.size(); i++) {
        int u = order[i];
        for (int v : adj[u])
            if (v != par_[u] && !removed_[v]) { par_[v] = u; order.push_back(v); }
    }
    return order;
}

int findCentroid(int root) {
    vector<int> order = bfsOrder(root);
    for (int i = (int)order.size() - 1; i >= 0; i--) { // duyệt ngược: con xong trước cha
        int u = order[i];
        sz[u] = 1;
        for (int v : adj[u])
            if (v != par_[u] && !removed_[v]) sz[u] += sz[v];
    }
    int total = order.size(), c = root;
    while (true) { // nhánh quá nửa thì đi xuống
        int nxt = 0;
        for (int v : adj[c])
            if (v != par_[c] && !removed_[v] && sz[v] * 2 > total) nxt = v;
        if (!nxt) return c;
        c = nxt;
    }
}

// độ sâu (tính từ trọng tâm c) của các đỉnh thuộc nhánh chứa v, chỉ lấy độ sâu <= K
void collect(int v, int c, vector<int>& ds) {
    if (K < 1) return;
    vector<int> q = {v};
    par_[v] = c;
    dep[v] = 1;
    for (size_t i = 0; i < q.size(); i++) {
        int u = q[i];
        ds.push_back(dep[u]);
        if (dep[u] == K) continue; // sâu hơn K thì không ghép được
        for (int w : adj[u])
            if (w != par_[u] && !removed_[w]) {
                par_[w] = u;
                dep[w] = dep[u] + 1;
                q.push_back(w);
            }
    }
}

// Đệ quy ở đây an toàn: mỗi tầng mảnh nhỏ đi một nửa nên độ sâu không quá log2(n) + 1
void decompose(int root) {
    int c = findCentroid(root);
    removed_[c] = true;
    vector<int> used;
    cnt[0] = 1; // chính trọng tâm, độ sâu 0
    for (int v : adj[c]) {
        if (removed_[v]) continue;
        vector<int> ds;
        collect(v, c, ds);
        for (int d : ds)
            if (K - d <= n) ans += cnt[K - d]; // ghép với các nhánh trước
        for (int d : ds) { cnt[d]++; used.push_back(d); }
    }
    cnt[0] = 0;
    for (int d : used) cnt[d] = 0; // chỉ xoá ô đã dùng
    for (int v : adj[c])
        if (!removed_[v]) decompose(v);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> K;
    for (int i = 1; i < n; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    decompose(1);
    cout << ans << "\\n";
    return 0;
}
`,
      explain:
        'Có $O(\\log n)$ tầng, mỗi tầng duyệt tổng cộng $O(n)$ đỉnh, nên độ phức tạp là $O(n \\log n)$. Mỗi nhánh được ghép với các nhánh trước rồi mới thêm vào `cnt`, để không đếm cặp nằm cùng nhánh.',
    },
    {
      title: 'Tô màu đỉnh, hỏi đỉnh đã tô gần nhất (Xenia and Tree)',
      source: `// Input: n m, n-1 dòng "u v" (cây, đỉnh từ 1), rồi m truy vấn "t v"
//   t = 1: tô đỏ đỉnh v; t = 2: in khoảng cách từ v tới đỉnh đỏ gần nhất
// Ban đầu chỉ đỉnh 1 màu đỏ. Không dùng đệ quy (an toàn với cây đường thẳng).
#include <bits/stdc++.h>
using namespace std;

const int N = 200005, LOG = 18, INF = 1e9;
int n, m;
vector<int> adj[N];
bool removed_[N];
int cpar[N], clev[N];   // cha và mức của đỉnh trên cây trọng tâm
int dist_[LOG][N];      // dist_[k][v]: khoảng cách từ v tới tổ tiên trọng tâm mức k
int best[N];            // best[c]: khoảng cách nhỏ nhất từ c tới đỉnh đỏ đã tô
int par_[N], sz[N];

// BFS trong thành phần chứa r (bỏ qua đỉnh removed_), trả về thứ tự duyệt
vector<int> bfsOrder(int r) {
    vector<int> order = {r};
    par_[r] = 0;
    for (size_t i = 0; i < order.size(); i++) {
        int u = order[i];
        for (int v : adj[u])
            if (v != par_[u] && !removed_[v]) { par_[v] = u; order.push_back(v); }
    }
    return order;
}

void build() {
    // mỗi phần tử: (một đỉnh của thành phần, trọng tâm cha)
    vector<pair<int, int>> st = {{1, 0}};
    while (!st.empty()) {
        auto [r, p] = st.back();
        st.pop_back();
        vector<int> order = bfsOrder(r);
        for (int i = (int)order.size() - 1; i >= 0; i--) { // kích thước, duyệt ngược
            int u = order[i];
            sz[u] = 1;
            for (int v : adj[u])
                if (v != par_[u] && !removed_[v]) sz[u] += sz[v];
        }
        int total = order.size(), c = r;
        while (true) { // đi xuống nhánh còn quá nửa
            int nxt = 0;
            for (int v : adj[c])
                if (v != par_[c] && !removed_[v] && sz[v] * 2 > total) nxt = v;
            if (!nxt) break;
            c = nxt;
        }
        cpar[c] = p;
        clev[c] = p ? clev[p] + 1 : 0;
        int k = clev[c];
        // BFS từ trọng tâm: khoảng cách tới c của mọi đỉnh trong thành phần
        vector<int> q = {c};
        par_[c] = 0;
        dist_[k][c] = 0;
        for (size_t i = 0; i < q.size(); i++) {
            int u = q[i];
            for (int v : adj[u])
                if (v != par_[u] && !removed_[v]) {
                    par_[v] = u;
                    dist_[k][v] = dist_[k][u] + 1;
                    q.push_back(v);
                }
        }
        removed_[c] = true;
        for (int v : adj[c])
            if (!removed_[v]) st.push_back({v, c});
    }
}

void paint(int v) { // cập nhật mọi tổ tiên trọng tâm của v
    for (int c = v; c; c = cpar[c])
        best[c] = min(best[c], dist_[clev[c]][v]);
}

int query(int v) {
    int res = INF;
    for (int c = v; c; c = cpar[c])
        res = min(res, best[c] + dist_[clev[c]][v]);
    return res;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> m;
    for (int i = 1; i < n; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    build();
    fill(best, best + n + 1, INF);
    paint(1);
    while (m--) {
        int t, v;
        cin >> t >> v;
        if (t == 1) paint(v);
        else cout << query(v) << "\\n";
    }
    return 0;
}
`,
      explain:
        'Lúc dựng, code lưu `cpar[c]` (trọng tâm cha), `clev[c]` (mức) và `dist_[k][v]` (khoảng cách từ $v$ tới tổ tiên trọng tâm mức $k$, tính bằng BFS trong mảnh). Đường đi giữa hai đỉnh bất kỳ luôn đi qua một tổ tiên trọng tâm chung của chúng. Vì vậy `paint` cập nhật `best` trên $O(\\log n)$ tổ tiên, còn `query` lấy giá trị nhỏ nhất của `best[c] + dist_[clev[c]][v]` trên cùng các tổ tiên đó. Dựng mất $O(n \\log n)$, mỗi thao tác mất $O(\\log n)$; code chỉ dùng stack và BFS tường minh nên không tràn stack trên cây đường thẳng.',
    },
  ],
};

export default content;
