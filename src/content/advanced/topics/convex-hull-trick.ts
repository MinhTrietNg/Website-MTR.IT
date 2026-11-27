import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'convex-hull-trick',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài mẫu: chia dãy `n` số dương thành các đoạn liên tiếp, mỗi đoạn tốn `(tổng đoạn)² + C`, tìm tổng nhỏ nhất. Với tổng tiền tố `S`: `dp[i] = min over j < i of dp[j] + (S[i] - S[j])² + C`, tính thẳng mất `O(n²)`.',
        },
        {
          type: 'p',
          text: 'Khai triển bình phương: `dp[i] = S[i]² + C + min(-2·S[j]·S[i] + dp[j] + S[j]²)`. Đặt `x = S[i]`, mỗi `j` là **một đường thẳng** `y = m·x + b` với `m = -2·S[j]`, `b = dp[j] + S[j]²`. Vậy mỗi bước cần: thêm một đường thẳng và hỏi **giá trị nhỏ nhất của các đường tại x**. Tập điểm thấp nhất tạo thành đường gấp khúc lồi (bao dưới), chỉ các đường trên bao mới có ích.',
        },
        {
          type: 'p',
          text: 'Ví dụ `a = [1, 2, 3]`, `C = 5`, `S = [0, 1, 3, 6]`: `dp[1] = 6`, `dp[2] = min(0 + 9, 6 + 4) + 5 = 14`, `dp[3] = min(0 + 36, 6 + 25, 14 + 9) + 5 = 28` (chia `[1, 2] [3]`).',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Trường hợp đơn điệu: hệ số góc thêm vào **giảm dần** và `x` truy vấn **tăng dần**. Giữ các đường trên bao trong một deque.',
            'Thêm đường `l3`: trong khi hai đường cuối `l1, l2` cùng `l3` làm `l2` thừa (giao điểm `l1`–`l3` nằm không xa hơn giao điểm `l1`–`l2`), bỏ `l2`. Rồi đẩy `l3` vào cuối.',
            'Truy vấn tại `x`: trong khi đường thứ hai cho giá trị không lớn hơn đường đầu, bỏ đường đầu (vì `x` chỉ tăng, nó không bao giờ tốt lại). Đáp án là giá trị đường đầu.',
            'Mỗi đường vào/ra deque một lần nên tổng `O(n)`. Nếu `x` không đơn điệu thì tìm kiếm nhị phân trên deque, `O(log n)` mỗi truy vấn.',
            'Trường hợp tổng quát (hệ số góc lộn xộn): dùng **Li Chao tree** — cây phân đoạn trên trục `x`, mỗi nút giữ một đường thắng tại điểm giữa; thêm đường và truy vấn đều `O(log)`.',
          ],
        },
        {
          type: 'table',
          headers: ['Cách', 'Điều kiện', 'Thêm đường', 'Truy vấn'],
          rows: [
            ['Duyệt mọi j', 'Không', '`O(1)`', '`O(n)`'],
            ['Deque (CHT)', 'Hệ số góc đơn điệu, `x` đơn điệu', '`O(1)` trung bình', '`O(1)` trung bình'],
            ['Deque + nhị phân', 'Hệ số góc đơn điệu', '`O(1)` trung bình', '`O(log n)`'],
            ['Li Chao tree', 'Không cần gì, chỉ cần biết miền `x`', '`O(log X)`', '`O(log X)`'],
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
          title: 'Chọn cách cài',
          text: 'Li Chao tree ngắn, khó sai và không cần điều kiện đơn điệu nên là lựa chọn an toàn khi thi. Nếu miền `x` lớn, nén toạ độ các `x` sẽ truy vấn rồi dựng cây trên chỉ số.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Phép so sánh giao điểm nhân chéo các số cỡ `10^17 · 10^9` rất dễ tràn `long long`: dùng `__int128` hoặc `long double`. Nhớ đổi dấu khi bài hỏi max thay vì min, và kiểm tra hướng đơn điệu (tăng hay giảm) của cả hệ số góc lẫn `x`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'CHT bằng deque (hệ số góc giảm, x tăng)',
      source: `// Input: n C, rồi n số a[i] (n <= 2e5, 1 <= a[i] <= 1000, C <= 1e9)
// Output: min tổng ((tổng đoạn)^2 + C) khi chia dãy thành các đoạn liên tiếp
#include <bits/stdc++.h>
using namespace std;
typedef long long ll;

struct Line { ll m, b; ll at(ll x) const { return m * x + b; } };

// l2 thừa nếu giao điểm (l1, l3) nằm không xa hơn giao điểm (l1, l2); cần m1 > m2 > m3
bool bad(const Line& l1, const Line& l2, const Line& l3) {
    return (__int128)(l3.b - l1.b) * (l1.m - l2.m) <= (__int128)(l2.b - l1.b) * (l1.m - l3.m);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n; ll C;
    cin >> n >> C;
    vector<ll> S(n + 1, 0), dp(n + 1, 0);
    for (int i = 1; i <= n; i++) { ll x; cin >> x; S[i] = S[i - 1] + x; }

    deque<Line> dq;
    dq.push_back({0, 0}); // j = 0: m = -2*S[0], b = dp[0] + S[0]^2
    for (int i = 1; i <= n; i++) {
        ll x = S[i];
        // x tăng dần: đường đầu thua đường thứ hai thì bỏ hẳn
        while (dq.size() >= 2 && dq[1].at(x) <= dq[0].at(x)) dq.pop_front();
        dp[i] = dq[0].at(x) + x * x + C;
        Line nw = {-2 * S[i], dp[i] + S[i] * S[i]}; // hệ số góc giảm dần
        while (dq.size() >= 2 && bad(dq[dq.size() - 2], dq.back(), nw)) dq.pop_back();
        dq.push_back(nw);
    }
    cout << dp[n] << "\\n";
    return 0;
}
`,
      explain:
        'Mỗi đường vào và ra deque tối đa một lần nên `O(n)`. Phép nhân chéo trong `bad` dùng `__int128` để tránh tràn số.',
    },
    {
      title: 'Cùng bài toán, dùng Li Chao tree trên toạ độ đã nén',
      source: `// Input/Output giống chương trình trên; Li Chao tree không cần hệ số góc đơn điệu
#include <bits/stdc++.h>
using namespace std;
typedef long long ll;

struct Line { ll m, b; ll at(ll x) const { return m * x + b; } };
const ll INF = LLONG_MAX;
int sz;
vector<ll> xs;       // các x sẽ truy vấn, đã sắp tăng
vector<Line> tr;     // mỗi nút giữ đường thắng tại điểm giữa đoạn

void add(Line nw, int node, int l, int r) {
    int mid = (l + r) / 2;
    bool lef = nw.at(xs[l]) < tr[node].at(xs[l]);
    bool mi = nw.at(xs[mid]) < tr[node].at(xs[mid]);
    if (mi) swap(nw, tr[node]); // nút giữ đường tốt hơn tại mid
    if (l == r) return;
    if (lef != mi) add(nw, 2 * node, l, mid);   // đường thua có thể thắng bên trái
    else add(nw, 2 * node + 1, mid + 1, r);     // hoặc bên phải
}

ll query(int p, int node, int l, int r) {
    ll res = tr[node].at(xs[p]);
    if (l == r) return res;
    int mid = (l + r) / 2;
    if (p <= mid) return min(res, query(p, 2 * node, l, mid));
    return min(res, query(p, 2 * node + 1, mid + 1, r));
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n; ll C;
    cin >> n >> C;
    vector<ll> S(n + 1, 0), dp(n + 1, 0);
    for (int i = 1; i <= n; i++) { ll x; cin >> x; S[i] = S[i - 1] + x; }
    xs = S; // S tăng ngặt vì a[i] >= 1, chỉ số i ứng với x = S[i]
    sz = n + 1;
    tr.assign(4 * sz, Line{0, (ll)4e18}); // đường "vô cùng" ban đầu
    add({0, 0}, 1, 0, n);
    for (int i = 1; i <= n; i++) {
        dp[i] = query(i, 1, 0, n) + S[i] * S[i] + C;
        add({-2 * S[i], dp[i] + S[i] * S[i]}, 1, 0, n);
    }
    cout << dp[n] << "\\n";
    return 0;
}
`,
      explain:
        'Thêm đường và truy vấn đều `O(log n)` nên tổng `O(n log n)`. Đường khởi tạo có hệ số góc 0 và tung độ rất lớn nên không bao giờ thắng, đồng thời không tràn khi tính giá trị.',
    },
  ],
};

export default content;
