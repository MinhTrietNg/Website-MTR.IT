import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'dsu-advanced',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'DSU thường chỉ trả lời câu hỏi hai phần tử có cùng nhóm hay không. Bài nâng cao hỏi thêm quan hệ giữa chúng, ví dụ hiệu $a[v] - a[u]$ bằng bao nhiêu, hay $u$ và $v$ cùng phe hay khác phe.',
        },
        {
          type: 'p',
          text: 'Gọi $p[v]$ là cha của $v$. Ta lưu thêm $d[v] = a[v] - a[p[v]]$, tức độ lệch từ $v$ tới cha của nó. Khi nén đường, ta cộng dồn các độ lệch để $d[v]$ thành độ lệch từ $v$ tới gốc. Cách làm này gọi là **DSU có trọng số**.',
        },
        {
          type: 'p',
          text: 'Ví dụ: biết $a[2] - a[1] = 5$ và $a[3] - a[2] = 3$. Sau hai lần gộp, gốc là 1, $d[2] = 5$ và $d[3] = 8$. Khi hỏi $a[3] - a[1]$, ta trả lời $d[3] - d[1] = 8$. Nếu thêm điều kiện $a[3] - a[1] = 7$ thì phát hiện mâu thuẫn ngay, vì $8 \\ne 7$.',
        },
        {
          type: 'p',
          text: 'Quan hệ cùng phe, khác phe là trường hợp riêng. Khi đó $d[v]$ chỉ nhận 0 hoặc 1, và phép cộng được thay bằng phép XOR. Phép XOR ký hiệu là $\\oplus$, trong C++ viết `^`; với hai số 0, 1 thì $x \\oplus y = 1$ khi và chỉ khi $x \\ne y$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Hàm `find(v)`: tìm gốc $r$ của $p[v]$ bằng đệ quy, rồi chạy `d[v] += d[p[v]]` và gán `p[v] = r`. Phải cộng trước rồi mới đổi cha, vì sau khi đổi cha thì không còn đọc được độ lệch của cha cũ.',
            'Thêm điều kiện $a[v] - a[u] = w$: tìm gốc $\\mathit{ru}$ của $u$ và gốc $\\mathit{rv}$ của $v$. Nếu hai gốc trùng nhau, kiểm tra $d[v] - d[u]$ có bằng $w$ không. Nếu khác nhau, nối $\\mathit{rv}$ vào $\\mathit{ru}$ với $d[\\mathit{rv}] = w + d[u] - d[v]$.',
          ],
        },
        {
          type: 'p',
          text: '**DSU rollback** cho phép quay lui các lần gộp. Cấu trúc này bỏ nén đường và chỉ gộp theo kích thước, nên độ sâu cây vẫn là $O(\\log n)$. Mỗi lần một đỉnh sâu thêm một tầng, cây chứa nó lớn ít nhất gấp đôi, nên độ sâu không vượt quá $\\log n$ (cơ số 2). Mỗi lần gộp, ta đẩy cặp $(\\mathit{rv}, \\mathit{ru})$ vào ngăn xếp; khi quay lui thì lấy cặp ra, gán lại `p[rv] = rv` và trừ lại kích thước của $\\mathit{ru}$.',
        },
        {
          type: 'p',
          text: 'Ứng dụng của DSU rollback là bài xóa cạnh offline (phần này chỉ giới thiệu), trong đó mỗi cạnh tồn tại trong một đoạn thời gian. Chia các đoạn này lên một cây phân đoạn (segment tree) dựng trên trục thời gian. Sau đó DFS trên cây này: vào nút thì gộp các cạnh của nút, ra khỏi nút thì rollback. Tổng độ phức tạp là $O(m \\log q \\log n)$, với $m$ là số cạnh và $q$ là số mốc thời gian.',
        },
        {
          type: 'table',
          headers: ['Loại DSU', 'Nén đường', 'Gộp theo kích thước', 'Một lần `find`', 'Dùng khi'],
          rows: [
            ['DSU thường', 'Có', 'Có', 'Gần $O(1)$', 'Chỉ cần biết cùng nhóm'],
            ['DSU có trọng số', 'Có (cộng dồn $d$)', 'Có', 'Gần $O(1)$', 'Hiệu giá trị, chẵn lẻ'],
            ['DSU rollback', 'Không', 'Có', '$O(\\log n)$', 'Cần hoàn tác, xóa cạnh offline'],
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
          text: 'Công thức $d[\\mathit{rv}]$ nên suy lại từ đẳng thức, không nhớ máy móc. Sau `find`, mọi $x$ thỏa $a[x] = a[r] + d[x]$ với $r$ là gốc của $x$. Thế vào $a[v] - a[u] = w$ được $a[\\mathit{rv}] - a[\\mathit{ru}] = w + d[u] - d[v]$. Với quan hệ chẵn lẻ, công thức là $d[\\mathit{rv}] = w \\oplus d[u] \\oplus d[v]$.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'DSU rollback mà lỡ nén đường thì quay lui sẽ sai, vì các thay đổi do nén đường không được ghi lại. Với DSU có trọng số, hiệu có thể vượt `int`, nên dùng `long long` cho mảng $d$.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'DSU có trọng số: kiểm tra và truy vấn hiệu a[v] - a[u]',
      source: `// Input: n q; mỗi truy vấn "1 u v w" (biết a[v]-a[u]=w) hoặc "2 u v" (hỏi a[v]-a[u])
// Output: OK / CONFLICT cho loại 1; hiệu hoặc ? cho loại 2
#include <bits/stdc++.h>
using namespace std;

typedef long long ll;
vector<int> p, sz;
vector<ll> d;  // d[v] = a[v] - a[p[v]], sau find là a[v] - a[gốc]

int find(int v) {
    if (p[v] == v) return v;
    int r = find(p[v]);
    d[v] += d[p[v]];  // cộng độ lệch của cha TRƯỚC khi đổi cha
    p[v] = r;
    return r;
}

bool unite(int u, int v, ll w) {  // ghi nhận a[v] - a[u] = w
    int ru = find(u), rv = find(v);
    if (ru == rv) return d[v] - d[u] == w;
    ll x = w + d[u] - d[v];  // a[rv] - a[ru]
    if (sz[ru] < sz[rv]) { swap(ru, rv); x = -x; }
    p[rv] = ru; d[rv] = x; sz[ru] += sz[rv];
    return true;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    p.resize(n + 1); sz.assign(n + 1, 1); d.assign(n + 1, 0);
    iota(p.begin(), p.end(), 0);
    while (q--) {
        int type, u, v;
        cin >> type >> u >> v;
        if (type == 1) {
            ll w; cin >> w;
            cout << (unite(u, v, w) ? "OK" : "CONFLICT") << "\\n";
        } else {
            if (find(u) != find(v)) cout << "?\\n";
            else cout << d[v] - d[u] << "\\n";
        }
    }
    return 0;
}
`,
      explain:
        'Mỗi thao tác chạy gần $O(1)$ nhờ nén đường và gộp theo kích thước. Dòng cộng `d[v] += d[p[v]]` phải đứng trước dòng `p[v] = r`.',
    },
    {
      title: 'DSU rollback: lưu mốc và quay lui',
      source: `// Input: n q; "1 u v" gộp, "2" lưu mốc, "3" quay lui về mốc gần nhất, "4 u v" hỏi
// Output: YES/NO cho mỗi truy vấn loại 4
#include <bits/stdc++.h>
using namespace std;

vector<int> p, sz;
vector<pair<int, int>> hist;  // (gốc bị nối, gốc nhận), -1 nếu lần gộp vô ích
vector<int> marks;

int find(int v) {  // KHÔNG nén đường để còn quay lui được
    while (p[v] != v) v = p[v];
    return v;
}

void unite(int u, int v) {
    u = find(u); v = find(v);
    if (u == v) { hist.push_back({-1, -1}); return; }
    if (sz[u] < sz[v]) swap(u, v);
    p[v] = u; sz[u] += sz[v];
    hist.push_back({v, u});
}

void rollback() {  // hoàn tác đến mốc gần nhất
    int mk = marks.back(); marks.pop_back();
    while ((int)hist.size() > mk) {
        auto [v, u] = hist.back(); hist.pop_back();
        if (v == -1) continue;
        p[v] = v; sz[u] -= sz[v];
    }
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    p.resize(n + 1); sz.assign(n + 1, 1);
    iota(p.begin(), p.end(), 0);
    while (q--) {
        int type; cin >> type;
        if (type == 1) { int u, v; cin >> u >> v; unite(u, v); }
        else if (type == 2) marks.push_back(hist.size());
        else if (type == 3) { if (!marks.empty()) rollback(); }
        else {
            int u, v; cin >> u >> v;
            cout << (find(u) == find(v) ? "YES" : "NO") << "\\n";
        }
    }
    return 0;
}
`,
      explain:
        'Mỗi lần `find` tốn $O(\\log n)$ vì chỉ gộp theo kích thước. Tổng chi phí quay lui không vượt quá số lần gộp đã làm.',
    },
  ],
};

export default content;
