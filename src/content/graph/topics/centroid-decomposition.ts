import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'centroid-decomposition',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Trọng tâm** (centroid) của cây `n` đỉnh là đỉnh mà khi xoá nó đi, mỗi mảnh còn lại có **không quá `n/2` đỉnh**. Cây nào cũng có ít nhất một trọng tâm.',
        },
        {
          type: 'p',
          text: 'Phân rã trọng tâm làm như sau: tìm trọng tâm `c`, xử lý mọi đường đi **đi qua `c`**, xoá `c` rồi làm lại trên từng mảnh. Mỗi lần xuống một tầng, kích thước mảnh giảm ít nhất một nửa, nên chỉ có `O(log n)` tầng. Mỗi đỉnh nằm trong `O(log n)` mảnh, tổng công việc thường là `O(n log n)`.',
        },
        {
          type: 'p',
          text: 'Mấu chốt: một đường `u–v` bất kỳ đi qua **đúng một** trọng tâm được chọn sớm nhất trong các đỉnh trên đường đó. Vì vậy mỗi cặp đỉnh được đếm đúng một lần. Ví dụ đường thẳng `1-2-3-4-5`: trọng tâm là 3, các mảnh `{1, 2}` và `{4, 5}` có 2 đỉnh, không vượt quá `5/2`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Tính `sz` của mảnh hiện tại bằng một DFS (bỏ qua đỉnh đã xoá). Gọi `total = sz[gốc mảnh]`.',
            'Tìm trọng tâm: từ gốc mảnh, nếu có con `v` với `sz[v] * 2 > total` thì đi xuống `v`; không còn con nào như vậy thì đỉnh đang đứng là trọng tâm.',
            'Đếm cặp qua trọng tâm `c`: duyệt lần lượt từng nhánh con, lấy danh sách độ sâu `d` của nhánh đó. Với mỗi `d`, cộng `cnt[K - d]` (số đỉnh đã gặp ở các nhánh **trước**). Xong nhánh mới thêm các `d` vào `cnt`. Khởi tạo `cnt[0] = 1` cho chính `c`.',
            'Xoá dấu `cnt` đã dùng, đánh dấu `c` đã xoá, gọi đệ quy cho từng mảnh còn lại.',
          ],
        },
        {
          type: 'table',
          headers: ['Bài toán', 'Việc làm tại mỗi trọng tâm c', 'Độ phức tạp'],
          rows: [
            ['Đếm cặp có khoảng cách đúng K', 'Ghép độ sâu từ các nhánh khác nhau bằng mảng `cnt`', '`O(n log n)`'],
            ['Đếm cặp có khoảng cách ≤ K', 'Sắp xếp độ sâu, hai con trỏ, trừ phần cặp cùng nhánh', '`O(n log² n)`'],
            ['Tô màu đỉnh, hỏi đỉnh tô gần nhất', 'Lưu `best[c]` = khoảng cách nhỏ nhất từ c tới đỉnh tô trong mảnh của c; truy vấn đi theo các tổ tiên trên cây trọng tâm', '`O(log n)` mỗi thao tác (khi lưu sẵn khoảng cách)'],
          ],
        },
        {
          type: 'p',
          text: 'Với bài tô màu: tô đỉnh `v` thì đi qua mọi tổ tiên `c` của `v` trên **cây trọng tâm** và cập nhật `best[c] = min(best[c], dist(c, v))`. Hỏi đỉnh `v` thì lấy min của `best[c] + dist(c, v)` trên cùng các tổ tiên. Có `O(log n)` tổ tiên nên mỗi thao tác rất nhanh.',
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
          text: 'Luôn tính lại `sz` cho từng mảnh trước khi tìm trọng tâm, vì `sz` cũ là của cây lớn hơn. Khi đếm cặp, ghép nhánh mới với các nhánh **đã duyệt** thì tự động không đếm cặp nằm cùng một nhánh. Cắt DFS thu độ sâu khi `d > K` để tiết kiệm thời gian.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Mảng `cnt` phải được xoá về 0 **chỉ ở những ô đã dùng**; xoá cả mảng mỗi lần sẽ thành `O(n²)`. Số cặp có thể tới `n(n-1)/2`, nhớ dùng `long long`. Mọi DFS đều phải bỏ qua đỉnh đã đánh dấu `removed`. Các hàm `calcSize`, `findCentroid`, `collect` trong code mẫu là **đệ quy**: ở lần phân rã đầu tiên trên cây đường thẳng `n ~ 2·10^5`, độ sâu đệ quy bằng `n` và có thể tràn stack trên máy chấm giới hạn stack nhỏ; khi đó viết lại bằng BFS (lấy thứ tự, tính kích thước bằng cách duyệt ngược) như ở bài HLD. Các lần phân rã sau chỉ sâu tối đa bằng kích thước thành phần.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đếm số cặp đỉnh có khoảng cách đúng K',
      source: `// Input: n K, tiếp theo n-1 dòng "u v" (cạnh của cây, đỉnh từ 1)
// Output: số cặp đỉnh không thứ tự có khoảng cách đúng K
#include <bits/stdc++.h>
using namespace std;

const int N = 200005;
int n, K;
vector<int> adj[N];
bool removed_[N];
int sz[N];
long long cnt[N], ans = 0;

int calcSize(int u, int p) {
    sz[u] = 1;
    for (int v : adj[u])
        if (v != p && !removed_[v]) sz[u] += calcSize(v, u);
    return sz[u];
}

int findCentroid(int u, int p, int total) {
    for (int v : adj[u])
        if (v != p && !removed_[v] && sz[v] * 2 > total)
            return findCentroid(v, u, total); // nhánh quá nửa thì đi xuống
    return u;
}

void collect(int u, int p, int d, vector<int>& ds) {
    if (d > K) return; // sâu hơn K thì không ghép được
    ds.push_back(d);
    for (int v : adj[u])
        if (v != p && !removed_[v]) collect(v, u, d + 1, ds);
}

void decompose(int root) {
    int c = findCentroid(root, 0, calcSize(root, 0));
    removed_[c] = true;
    vector<int> used;
    cnt[0] = 1; // chính trọng tâm, độ sâu 0
    for (int v : adj[c]) {
        if (removed_[v]) continue;
        vector<int> ds;
        collect(v, c, 1, ds);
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
        'Có `O(log n)` tầng, mỗi tầng duyệt tổng cộng `O(n)` đỉnh nên độ phức tạp `O(n log n)`. Chú ý ghép mỗi nhánh với các nhánh trước rồi mới thêm vào `cnt`, để không đếm cặp cùng nhánh.',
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
        'Khi dựng cây trọng tâm, lưu `cpar[c]` (trọng tâm cha), `clev[c]` (mức) và `dist_[k][v]` (khoảng cách từ `v` tới tổ tiên trọng tâm mức `k`, tính bằng BFS trong thành phần). Đường đi giữa hai đỉnh bất kỳ luôn đi qua một tổ tiên trọng tâm chung của chúng, nên `paint` cập nhật `best` trên chuỗi `O(log n)` tổ tiên và `query` lấy min `best[c] + dist_[clev[c]][v]` trên cùng chuỗi. Dựng `O(n log n)`, mỗi thao tác `O(log n)`. Toàn bộ dùng stack và BFS tường minh nên không tràn stack trên cây đường thẳng.',
    },
  ],
};

export default content;
