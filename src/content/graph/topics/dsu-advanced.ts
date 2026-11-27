import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'dsu-advanced',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'DSU thường chỉ trả lời "hai phần tử có cùng nhóm không". Bài nâng cao hỏi thêm **quan hệ** giữa chúng, ví dụ "`a[v] - a[u]` bằng bao nhiêu" hay "`u` và `v` cùng phe hay khác phe". Ta lưu thêm `d[v]` = độ lệch từ `v` tới **cha** của nó. Khi nén đường, cộng dồn để `d[v]` thành độ lệch tới **gốc**.',
        },
        {
          type: 'p',
          text: 'Ví dụ: biết `a[2] - a[1] = 5` và `a[3] - a[2] = 3`. Sau hai lần gộp, gốc là 1, `d[2] = 5`, `d[3] = 8`. Hỏi `a[3] - a[1]` thì trả `d[3] - d[1] = 8`. Thêm điều kiện `a[3] - a[1] = 7` thì phát hiện mâu thuẫn ngay.',
        },
        {
          type: 'p',
          text: 'Quan hệ chẵn lẻ (cùng phe/khác phe) là trường hợp đặc biệt: thay phép cộng bằng phép XOR trên 0/1.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            '`find(v)`: tìm gốc `r` của `p[v]` (đệ quy), rồi `d[v] += d[p[v]]` và gán `p[v] = r`. Thứ tự quan trọng: cộng **trước** khi đổi cha.',
            'Thêm điều kiện `a[v] - a[u] = w`: tìm gốc `ru, rv`. Nếu trùng gốc, kiểm tra `d[v] - d[u] == w`. Nếu khác, nối `rv` vào `ru` với `d[rv] = w + d[u] - d[v]`.',
            '**Rollback**: bỏ nén đường, chỉ gộp theo kích thước (độ sâu cây vẫn `O(log n)`). Mỗi lần gộp đẩy `(rv, ru)` vào ngăn xếp; quay lui thì lấy ra, trả `p[rv] = rv` và trừ lại kích thước.',
            '**Xóa cạnh offline (giới thiệu)**: mỗi cạnh "sống" trong một đoạn thời gian. Chia các đoạn lên cây phân đoạn theo thời gian, DFS trên cây đó: vào nút thì gộp các cạnh của nút, ra khỏi nút thì rollback. Tổng `O(m log q log n)`.',
          ],
        },
        {
          type: 'table',
          headers: ['Loại DSU', 'Nén đường', 'Gộp theo kích thước', 'find', 'Dùng khi'],
          rows: [
            ['DSU thường', 'Có', 'Có', 'gần `O(1)`', 'Chỉ cần biết cùng nhóm'],
            ['DSU có trọng số', 'Có (cộng dồn `d`)', 'Có', 'gần `O(1)`', 'Hiệu giá trị, chẵn lẻ'],
            ['DSU rollback', '**Không**', 'Có', '`O(log n)`', 'Cần hoàn tác, xóa cạnh offline'],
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
          text: 'Luôn suy công thức `d[rv]` từ đẳng thức `a[v] - a[u] = w` với `a[x] = a[gốc] + d[x]`, đừng nhớ máy móc. Với quan hệ chẵn lẻ: `d[rv] = w ^ d[u] ^ d[v]`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'DSU rollback mà lỡ nén đường thì quay lui sẽ sai, vì các thay đổi do nén đường không được ghi lại. Với DSU có trọng số, hiệu có thể vượt `int`: dùng `long long` cho `d`.',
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
        'Mỗi thao tác gần `O(1)` nhờ nén đường và gộp theo kích thước. Điểm mấu chốt là dòng cộng `d[v] += d[p[v]]` phải đứng trước `p[v] = r`.',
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
        'Mỗi `find` tốn `O(log n)` vì chỉ gộp theo kích thước. Quay lui có tổng chi phí không vượt số lần gộp đã làm.',
    },
  ],
};

export default content;
