import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'heavy-light-decomposition',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán: cây $n$ đỉnh, mỗi đỉnh có một giá trị. Cần làm nhiều lần hai việc: sửa giá trị của một đỉnh, và tính tổng (hoặc max) trên đường đi từ $u$ tới $v$. Đi qua từng đỉnh trên đường mất $O(n)$ cho mỗi truy vấn, quá chậm.',
        },
        {
          type: 'p',
          text: 'Phân rã nặng nhẹ (Heavy-Light Decomposition, HLD) cắt cây thành các **chuỗi nặng**. Ở mỗi đỉnh, con có cây con lớn nhất là con nặng, cạnh nối tới nó là cạnh nặng, các cạnh còn lại là cạnh nhẹ. Đi xuống theo một cạnh nhẹ thì kích thước cây con giảm ít nhất một nửa.',
        },
        {
          type: 'p',
          text: 'Vì vậy mọi đường từ gốc xuống đi qua tối đa $\\log n$ cạnh nhẹ, tức cắt ngang $O(\\log n)$ chuỗi. Kích thước cây con bắt đầu từ $n$ và chỉ giảm một nửa được khoảng $\\log n$ lần (cơ số 2), tức chừng 18 lần khi $n = 2 \\cdot 10^5$.',
        },
        {
          type: 'p',
          text: 'Ví dụ: gốc 1 có con 2 (cây con gồm ba đỉnh 2, 4, 5) và con 3 (một đỉnh), các cạnh nhập theo thứ tự $(1, 2)$, $(1, 3)$, $(2, 4)$, $(2, 5)$. Con nặng của 1 là 2. Hai con 4 và 5 của đỉnh 2 cùng kích thước 1. Code mẫu chỉ đổi con nặng khi gặp con lớn hơn hẳn, nên giữ con gặp trước trong danh sách kề là 4.',
        },
        {
          type: 'p',
          text: 'Chuỗi nặng gồm các đỉnh 1, 2, 4, còn 3 và 5 là hai chuỗi một đỉnh. Đánh số DFS đi con nặng trước cho $\\mathit{pos}[1] = 0$, $\\mathit{pos}[2] = 1$, $\\mathit{pos}[4] = 2$, $\\mathit{pos}[5] = 3$, $\\mathit{pos}[3] = 4$, nên chuỗi 1, 2, 4 thành đoạn liên tiếp $[0, 2]$ trên segment tree.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'DFS lần 1 tính $\\mathit{par}$, $\\mathit{dep}$, $\\mathit{sz}$ và $\\mathit{heavy}[u]$, tức con có $\\mathit{sz}$ lớn nhất của $u$. Nếu nhiều con cùng lớn nhất, chọn con nào cũng đúng; code mẫu giữ con gặp trước.',
            'DFS lần 2 gán $\\mathit{head}[u]$ là đỉnh đầu của chuỗi chứa $u$ và $\\mathit{pos}[u]$ là số thứ tự của $u$. Luôn đi vào $\\mathit{heavy}[u]$ trước để nó cùng $\\mathit{head}$ với $u$; mỗi con nhẹ $v$ mở một chuỗi mới với $\\mathit{head}[v] = v$.',
            'Dựng segment tree trên mảng giá trị xếp theo thứ tự $\\mathit{pos}$. Sửa đỉnh $u$ là sửa điểm tại vị trí $\\mathit{pos}[u]$.',
            'Truy vấn đường từ $u$ tới $v$: khi $\\mathit{head}[u] \\ne \\mathit{head}[v]$, chọn đỉnh có $\\mathit{head}$ sâu hơn, giả sử là $u$. Lấy đoạn $[\\mathit{pos}[\\mathit{head}[u]], \\mathit{pos}[u]]$ rồi nhảy lên bằng câu lệnh `u = par[head[u]]`.',
            'Khi hai đỉnh đã cùng chuỗi, lấy thêm đoạn nằm giữa $\\mathit{pos}$ của chúng. Mỗi truy vấn đường gồm $O(\\log n)$ đoạn, mỗi đoạn tốn $O(\\log n)$, tổng cộng $O(\\log^2 n)$.',
          ],
        },
        {
          type: 'table',
          headers: ['Bước', '$u$', '$v$', 'Đoạn lấy', 'Ghi chú'],
          rows: [
            ['1', '5', '3', '$[3, 3]$', 'Đỉnh $\\mathit{head}[5] = 5$ sâu hơn $\\mathit{head}[3] = 3$, nên lấy $[\\mathit{pos}[5], \\mathit{pos}[5]]$ rồi nhảy $u$ lên $\\mathit{par}[5] = 2$'],
            ['2', '2', '3', '$[4, 4]$', 'Đỉnh $\\mathit{head}[2] = 1$ nông hơn $\\mathit{head}[3] = 3$, nên lấy $[\\mathit{pos}[3], \\mathit{pos}[3]]$ rồi nhảy lên $\\mathit{par}[3] = 1$'],
            ['3', '1', '2', '$[0, 1]$', 'Cùng chuỗi có $\\mathit{head} = 1$, lấy $[\\mathit{pos}[1], \\mathit{pos}[2]]$ rồi dừng'],
          ],
        },
        {
          type: 'p',
          text: 'Bảng trên chạy tay truy vấn đường từ 5 tới 3 trên cây ví dụ. Ba đoạn $\\{5\\}$, $\\{3\\}$, $\\{1, 2\\}$ ghép lại đúng bằng các đỉnh trên đường 5, 2, 1, 3.',
        },
        {
          type: 'p',
          text: 'Cột $u$, $v$ ghi giá trị hai biến ở đầu mỗi bước, theo đúng code. Lệnh `swap(u, v)` có thể đổi chỗ hai biến: ở bước 2, code đổi để $u = 3$ rồi nhảy $u$ lên 1, nên bước 3 bắt đầu với $u = 1$, $v = 2$. Đổi chỗ không ảnh hưởng đáp án vì đường đi từ $u$ tới $v$ cũng là đường từ $v$ tới $u$.',
        },
        {
          type: 'p',
          text: 'Code mẫu đánh số bằng stack thay cho DFS đệ quy mà cây con của $u$ vẫn là một đoạn liên tiếp. Các con nhẹ treo ở $u$ và ở các đỉnh dưới $u$ trong chuỗi được đẩy vào stack sau mọi phần tử đã có khi tới $u$. Stack lấy phần tử vào sau ra trước, nên cả cây con của $u$ được đánh số xong rồi mới quay lại phần tử cũ.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'p',
          text: 'Muốn tính max thay cho tổng, chỉ cần sửa cách gộp. Mọi phép cộng hai giá trị của `seg` đổi thành `max`, còn `s = 0` trong `query` và `pathSum` đổi thành `s = LLONG_MIN`. Phần HLD giữ nguyên, vì nó chỉ cắt đường đi thành các đoạn $\\mathit{pos}$ liên tiếp.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo cài đặt',
          text: 'Vì DFS đi con nặng trước, cây con của $u$ vẫn là đoạn liên tiếp $[\\mathit{pos}[u], \\mathit{pos}[u] + \\mathit{sz}[u] - 1]$. Một cách đánh số dùng được cho cả truy vấn đường đi lẫn truy vấn cây con. Nếu giá trị nằm trên cạnh, gán giá trị của cạnh $(\\mathit{par}[v], v)$ cho đỉnh $v$ và bỏ đỉnh LCA ở đoạn cuối, tức lấy $[\\mathit{pos}[u] + 1, \\mathit{pos}[v]]$.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Khi chọn đỉnh để nhảy, so sánh $\\mathit{dep}[\\mathit{head}[u]]$ chứ không so $\\mathit{dep}[u]$, nếu không sẽ nhảy quá LCA. Với $n$ cỡ $2 \\cdot 10^5$ và cây dạng đường thẳng, DFS đệ quy có thể làm tràn stack trên một số máy chấm. Khi đó viết DFS bằng stack hoặc theo thứ tự BFS, như code mẫu bên dưới.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'HLD: sửa đỉnh và tính tổng trên đường đi',
      source: `// Input: n q; a[1..n]; n-1 cạnh "u v"; q truy vấn:
// "1 u x" gán a[u] = x, "2 u v" in tổng giá trị trên đường u-v
#include <bits/stdc++.h>
using namespace std;

const int N = 200005;
int n, q, cur = 0;
vector<int> adj[N];
int par[N], dep[N], sz[N], heavy[N], head[N], pos[N];
long long a[N], seg[2 * N];

void build() { // không đệ quy: an toàn với cây đường thẳng n ~ 2·10^5
    vector<int> order;                 // thứ tự BFS từ gốc 1
    order.push_back(1); par[1] = 0; dep[1] = 0;
    for (int i = 0; i < (int)order.size(); i++) {
        int u = order[i];
        for (int v : adj[u]) if (v != par[u]) {
            par[v] = u; dep[v] = dep[u] + 1; order.push_back(v);
        }
    }
    for (int i = n - 1; i >= 0; i--) { // duyệt ngược: con xong trước cha
        int u = order[i];
        sz[u] = 1; heavy[u] = 0;
        for (int v : adj[u]) if (v != par[u]) {
            sz[u] += sz[v];
            if (heavy[u] == 0 || sz[v] > sz[heavy[u]]) heavy[u] = v;
        }
    }
    vector<int> st = {1};              // mỗi phần tử là đầu một chuỗi nặng
    while (!st.empty()) {
        int h = st.back(); st.pop_back();
        for (int u = h; u; u = heavy[u]) { // đi hết chuỗi: pos liên tiếp
            head[u] = h; pos[u] = cur++;
            for (int v : adj[u])
                if (v != par[u] && v != heavy[u]) st.push_back(v); // chuỗi mới
        }
    }
}

void update(int i, long long x) { // segment tree dạng mảng, sửa điểm
    for (seg[i += n] = x; i > 1; i >>= 1) seg[i >> 1] = seg[i] + seg[i ^ 1];
}

long long query(int l, int r) { // tổng trên đoạn [l, r]
    long long s = 0;
    for (l += n, r += n + 1; l < r; l >>= 1, r >>= 1) {
        if (l & 1) s += seg[l++];
        if (r & 1) s += seg[--r];
    }
    return s;
}

long long pathSum(int u, int v) {
    long long s = 0;
    while (head[u] != head[v]) {
        if (dep[head[u]] < dep[head[v]]) swap(u, v); // so sánh độ sâu của head
        s += query(pos[head[u]], pos[u]);
        u = par[head[u]];
    }
    if (dep[u] > dep[v]) swap(u, v);
    return s + query(pos[u], pos[v]); // đoạn cuối trên cùng một chuỗi
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> q;
    for (int i = 1; i <= n; i++) cin >> a[i];
    for (int i = 1; i < n; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    build();
    for (int i = 1; i <= n; i++) seg[pos[i] + n] = a[i]; // dựng cây O(n)
    for (int i = n - 1; i >= 1; i--) seg[i] = seg[2 * i] + seg[2 * i + 1];
    while (q--) {
        int type;
        cin >> type;
        if (type == 1) {
            int u; long long x;
            cin >> u >> x;
            update(pos[u], x);
        } else {
            int u, v;
            cin >> u >> v;
            cout << pathSum(u, v) << "\\n";
        }
    }
    return 0;
}
`,
      explain:
        'Phần dựng chạy trong $O(n)$: BFS lấy thứ tự duyệt rồi duyệt ngược để tính `sz` và con nặng. Sau đó một stack tường minh đi hết từng chuỗi nặng, nên mỗi chuỗi là một đoạn `pos` liên tiếp. Segment tree được dựng thẳng từ lá lên; gọi `update` cho từng phần tử sẽ mất $O(n \\log n)$. Mỗi truy vấn đường đi tốn $O(\\log^2 n)$, mỗi lần sửa điểm tốn $O(\\log n)$, và vì không có đệ quy nên cây dạng đường thẳng không làm tràn stack.',
    },
  ],
};

export default content;
