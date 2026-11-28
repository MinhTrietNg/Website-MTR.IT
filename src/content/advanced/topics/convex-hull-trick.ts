import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'convex-hull-trick',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài mẫu: chia dãy $n$ số dương thành các đoạn liên tiếp. Đoạn có tổng $w$ thì tốn $w^2 + C$. Cần tìm tổng chi phí nhỏ nhất.',
        },
        {
          type: 'p',
          text: 'Gọi $S[i] = a[1] + a[2] + \\cdots + a[i]$ là tổng tiền tố, $S[0] = 0$. Gọi $\\mathit{dp}[i]$ là chi phí nhỏ nhất khi chia $i$ số đầu. Đoạn cuối là $a[j+1..i]$ nên:',
        },
        {
          type: 'math',
          tex: '\\mathit{dp}[i] = \\min_{0 \\le j < i} \\bigl(\\mathit{dp}[j] + (S[i] - S[j])^2\\bigr) + C',
          caption: 'Truy hồi của bài mẫu',
        },
        {
          type: 'p',
          text: 'Tính thẳng theo công thức này mất $O(n^2)$. Khai triển bình phương rồi đưa các số hạng chỉ phụ thuộc $i$ ra ngoài $\\min$:',
        },
        {
          type: 'math',
          tex: '\\begin{aligned} \\mathit{dp}[i] = S[i]^2 + C + \\min_{0 \\le j < i} \\bigl(&\\mathit{dp}[j] + S[j]^2\\\\ &- 2 S[j] \\cdot S[i]\\bigr) \\end{aligned}',
          caption: 'Sau khi khai triển bình phương',
        },
        {
          type: 'p',
          text: 'Đặt $x = S[i]$. Mỗi $j$ ứng với một đường thẳng $y = m x + b$, trong đó $m = -2 S[j]$ và $b = \\mathit{dp}[j] + S[j]^2$. Vậy ở mỗi bước $i$, ta hỏi giá trị nhỏ nhất của các đường đã có tại $x$, rồi thêm đường ứng với $j = i$.',
        },
        {
          type: 'p',
          text: 'Với mỗi $x$, lấy điểm thấp nhất trong các đường. Các điểm này tạo thành một đường gấp khúc lồi, gọi là **bao dưới**. Chỉ những đường nằm trên bao dưới mới có thể cho đáp án.',
        },
        {
          type: 'p',
          text: 'Ví dụ: $a = [1, 2, 3]$ và $C = 5$, nên $S = [0, 1, 3, 6]$. Ta có $\\mathit{dp}[1] = 6$ và $\\mathit{dp}[2] = \\min(0 + 9,\\ 6 + 4) + 5 = 14$. Cuối cùng $\\mathit{dp}[3] = \\min(0 + 36,\\ 6 + 25,\\ 14 + 9) + 5 = 28$, ứng với cách chia $[1, 2]$ và $[3]$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Trường hợp đơn điệu: hệ số góc của đường thêm vào giảm ngặt và $x$ truy vấn tăng dần. Giữ các đường trên bao dưới trong một deque. Nếu có thể có hai đường cùng hệ số góc, chỉ giữ đường có $b$ nhỏ hơn rồi mới xét bước 2, như hàm `add` của chương trình 2.',
            'Thêm đường mới $l_3$: xét hai đường cuối deque là $l_1$ và $l_2$. Nếu hoành độ giao điểm của $l_1$ với $l_3$ không lớn hơn hoành độ giao điểm của $l_1$ với $l_2$ thì $l_2$ thừa. Bỏ $l_2$ và xét lại, cuối cùng đẩy $l_3$ vào cuối deque.',
            'Truy vấn tại $x$: khi đường thứ hai cho giá trị không lớn hơn đường đầu thì bỏ đường đầu. Vì $x$ chỉ tăng nên đường đầu không bao giờ tốt trở lại. Đáp án là giá trị của đường đầu tại $x$.',
            'Mỗi lần thêm đường hay truy vấn tốn $O(1)$ khấu hao. Khấu hao nghĩa là tính trung bình trên cả dãy thao tác: mỗi đường vào và ra deque một lần, nên tổng thời gian là $O(n)$. Nếu $x$ không đơn điệu thì tìm kiếm nhị phân trên deque, mất $O(\\log n)$ mỗi truy vấn. Mỗi bước tìm loại được một nửa số đường, nên với $n = 10^5$ chỉ cần khoảng 17 bước.',
            'Trường hợp tổng quát, hệ số góc thêm vào không theo thứ tự nào: dùng **Li Chao tree**, một cây phân đoạn (segment tree) trên trục $x$. Mỗi nút của cây giữ đường thắng tại điểm giữa đoạn của nút. Thêm đường và truy vấn đều mất $O(\\log X)$, với $X$ là kích thước miền của $x$.',
          ],
        },
        {
          type: 'p',
          text: 'Hàm `bad` trong code so sánh hai hoành độ giao điểm ở bước 2 bằng nhân chéo:',
        },
        {
          type: 'math',
          tex: '\\frac{b_3 - b_1}{m_1 - m_3} \\le \\frac{b_2 - b_1}{m_1 - m_2} \\iff (b_3 - b_1)(m_1 - m_2) \\le (b_2 - b_1)(m_1 - m_3)',
          caption: 'Điều kiện bỏ đường giữa, đúng khi m₁ > m₂ > m₃',
        },
        {
          type: 'p',
          text: 'Phép nhân chéo giữ chiều bất đẳng thức chỉ khi hai mẫu đều dương, tức $m_1 > m_2 > m_3$. Nếu $m_1 = m_2$ thì một mẫu bằng 0 và phép so sánh vô nghĩa, nên cần bước gộp đường cùng hệ số góc ở trên.',
        },
        {
          type: 'p',
          text: 'Vì sao tìm kiếm nhị phân được: các đường trên bao dưới xếp theo hệ số góc giảm dần. Tại một $x$ cố định, giá trị của chúng giảm dần tới đường tốt nhất rồi tăng dần. So đường giữa với đường kề sau là biết đáy nằm bên nào. Khi đó không bỏ đường ở đầu nữa, nên dùng `vector` thay cho deque.',
        },
        {
          type: 'p',
          text: 'Bài lấy max: thay mỗi đường $y = m x + b$ bằng $y = -m x - b$, tìm min như trên rồi đổi dấu kết quả. Hệ số góc mới là $-m$, nên **hướng đơn điệu của hệ số góc đảo ngược**, còn $x$ giữ nguyên. Bài max có hệ số góc tăng ngặt và $x$ tăng thì sau khi đổi dấu rơi đúng vào trường hợp deque ở trên.',
        },
        {
          type: 'p',
          text: 'Ví dụ: tìm max của ba đường $y = x$, $y = 2x - 3$, $y = 3x - 8$ (hệ số góc $1, 2, 3$ tăng) tại $x = 1, 4, 6$. Đổi dấu được $y = -x$, $y = -2x + 3$, $y = -3x + 8$, hệ số góc $-1, -2, -3$ giảm ngặt. Tại $x = 1$ ba giá trị là $-1, 1, 5$, min là $-1$ nên max là $1$. Tại $x = 4$ được $-4, -5, -4$, max là $5$. Tại $x = 6$ được $-6, -9, -10$, max là $10$. Thử lại với ba đường ban đầu: tại $x = 6$ chúng cho $6, 9, 10$.',
        },
        {
          type: 'p',
          text: 'Nếu hệ số góc tăng và $x$ giảm (bài min), đặt $m\' = -m$ và $x\' = -x$. Vì $m x = m\' x\'$ nên giá trị mỗi đường không đổi, còn $m\'$ giảm và $x\'$ tăng: lại về trường hợp deque. Nếu hệ số góc và $x$ cùng tăng hoặc cùng giảm thì phép đổi này không giúp được. Khi đó dùng tìm kiếm nhị phân như chương trình 2, hoặc Li Chao tree. Chương trình 2 cần hệ số góc không tăng, nên nếu hệ số góc tăng thì đổi $m\' = -m$, $x\' = -x$ trước.',
        },
        {
          type: 'table',
          headers: ['Bài', 'Hệ số góc', '$x$ truy vấn', 'Cách đưa về chương trình 1'],
          rows: [
            ['min', 'giảm ngặt', 'tăng', 'Dùng ngay'],
            ['min', 'tăng ngặt', 'giảm', 'Đổi $m\' = -m$, $x\' = -x$'],
            ['max', 'tăng ngặt', 'tăng', 'Đổi dấu đường: $-m$, $-b$'],
            ['max', 'giảm ngặt', 'giảm', 'Đổi dấu đường, rồi làm như dòng thứ hai'],
          ],
        },
        {
          type: 'table',
          headers: ['Cách', 'Điều kiện', 'Thêm đường', 'Truy vấn'],
          rows: [
            ['Duyệt mọi $j$', 'Không', '$O(1)$', '$O(n)$'],
            ['Deque (CHT)', 'Hệ số góc và $x$ đều đơn điệu', '$O(1)$ khấu hao', '$O(1)$ khấu hao'],
            ['Deque và tìm kiếm nhị phân', 'Hệ số góc đơn điệu', '$O(1)$ khấu hao', '$O(\\log n)$'],
            ['Li Chao tree', 'Chỉ cần biết trước miền của $x$', '$O(\\log X)$', '$O(\\log X)$'],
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
          text: 'Li Chao tree ngắn, khó sai và không cần điều kiện đơn điệu nên là lựa chọn an toàn khi thi. Nếu miền của $x$ lớn, nén tọa độ các giá trị $x$ sẽ truy vấn rồi dựng cây trên chỉ số. Nếu các $x$ có thể trùng nhau, phải `sort` rồi `unique` mảng `xs` trước khi dựng cây, và đổi $x$ sang chỉ số bằng `lower_bound`. Chương trình Li Chao bên dưới gán thẳng `xs = S` chỉ vì $S$ tăng ngặt.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Phép so sánh giao điểm nhân chéo hai số, tích có thể cỡ $10^{17} \\cdot 10^9 = 10^{26}$ nên tràn `long long`. Dùng `__int128` để so sánh chính xác. Không dùng `long double` cho phép so sánh này: phần định trị của nó chỉ có 64 bit (trên MSVC chỉ 53 bit vì `long double` trùng `double`), còn $10^{26}$ cần khoảng 87 bit. Khi hai vế gần bằng nhau, phép làm tròn có thể đổi kết quả của `<=` và làm bỏ nhầm một đường của bao. Nhớ đổi dấu khi bài hỏi max chứ không phải min, và kiểm tra hướng đơn điệu (tăng hay giảm) của cả hệ số góc lẫn $x$.',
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

// l2 thừa nếu hoành độ giao điểm (l1, l3) không lớn hơn hoành độ giao điểm (l1, l2)
// cần m1 > m2 > m3 (giảm ngặt) để nhân chéo không đổi chiều bất đẳng thức
bool bad(const Line& l1, const Line& l2, const Line& l3) {
    return (__int128)(l3.b - l1.b) * (l1.m - l2.m) <= (__int128)(l2.b - l1.b) * (l1.m - l3.m);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n; ll C;
    cin >> n >> C;
    vector<ll> S(n + 1, 0), dp(n + 1, 0);
    for (int i = 1; i <= n; i++) { ll v; cin >> v; S[i] = S[i - 1] + v; }

    deque<Line> dq;
    dq.push_back({0, 0}); // j = 0: m = -2*S[0], b = dp[0] + S[0]^2
    for (int i = 1; i <= n; i++) {
        ll x = S[i];
        // x tăng dần: đường đầu thua đường thứ hai thì bỏ hẳn
        while (dq.size() >= 2 && dq[1].at(x) <= dq[0].at(x)) dq.pop_front();
        dp[i] = dq[0].at(x) + x * x + C;
        Line nw = {-2 * S[i], dp[i] + S[i] * S[i]}; // a[i] >= 1 nên m giảm ngặt
        while (dq.size() >= 2 && bad(dq[dq.size() - 2], dq.back(), nw)) dq.pop_back();
        dq.push_back(nw);
    }
    cout << dp[n] << "\\n";
    return 0;
}
`,
      explain:
        'Mỗi đường vào và ra deque tối đa một lần nên tổng thời gian là $O(n)$. Phép nhân chéo trong `bad` dùng `__int128` để tránh tràn số.',
    },
    {
      title: 'Bao dưới và tìm kiếm nhị phân (x truy vấn bất kỳ)',
      source: `// Input: q, rồi q dòng "1 m b" (thêm đường, m không tăng) hoặc "2 x" (hỏi min)
// Giới hạn: |m|, |x| <= 1e9 và |b| <= 1e18, nên |m*x + b| <= 2e18 không tràn long long
// Output: với mỗi truy vấn loại 2, in min (m*x + b) trên các đường đã thêm
#include <bits/stdc++.h>
using namespace std;
typedef long long ll;

struct Line { ll m, b; ll at(ll x) const { return m * x + b; } };

// l2 thừa nếu hoành độ giao điểm (l1, l3) không lớn hơn hoành độ giao điểm (l1, l2)
// cần m1 > m2 > m3 (giảm ngặt) để nhân chéo không đổi chiều bất đẳng thức
bool bad(const Line& l1, const Line& l2, const Line& l3) {
    return (__int128)(l3.b - l1.b) * (l1.m - l2.m) <= (__int128)(l2.b - l1.b) * (l1.m - l3.m);
}

vector<Line> hull; // không xoá đầu nên vector là đủ

void add(Line nw) {
    if (!hull.empty() && hull.back().m == nw.m) { // cùng hệ số góc: giữ đường thấp hơn
        if (hull.back().b <= nw.b) return;
        hull.pop_back();
    }
    while (hull.size() >= 2 && bad(hull[hull.size() - 2], hull.back(), nw)) hull.pop_back();
    hull.push_back(nw);
}

ll query(ll x) {
    // giá trị các đường trên bao tại x giảm rồi tăng: tìm đáy
    int lo = 0, hi = (int)hull.size() - 1;
    while (lo < hi) {
        int mid = (lo + hi) / 2;
        if (hull[mid].at(x) >= hull[mid + 1].at(x)) lo = mid + 1;
        else hi = mid;
    }
    return hull[lo].at(x);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int q;
    cin >> q;
    while (q--) {
        int t;
        cin >> t;
        if (t == 1) { ll m, b; cin >> m >> b; add({m, b}); }
        else { ll x; cin >> x; cout << query(x) << "\\n"; }
    }
    return 0;
}
`,
      explain:
        'Thêm đường vẫn là $O(1)$ khấu hao, mỗi truy vấn mất $O(\\log n)$. Hai đường cùng hệ số góc được xử lý riêng trước khi gọi `bad`, vì `bad` cần hệ số góc giảm ngặt. Chương trình giả sử có ít nhất một đường trước truy vấn đầu tiên.',
    },
    {
      title: 'Bài chia đoạn của chương trình 1, dùng Li Chao tree trên các x truy vấn',
      source: `// Input/Output giống chương trình 1 (bài chia đoạn): n C, rồi n số a[i]
// Li Chao tree không cần hệ số góc đơn điệu; cây dựng trên chỉ số của mảng xs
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
    for (int i = 1; i <= n; i++) { ll v; cin >> v; S[i] = S[i - 1] + v; }
    // các x truy vấn là S[0..n], đã tăng ngặt vì a[i] >= 1 nên không cần sort, unique;
    // chỉ số i trên cây ứng với x = S[i]
    xs = S;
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
        'Thêm đường và truy vấn đều mất $O(\\log n)$ nên tổng là $O(n \\log n)$. Đường khởi tạo có hệ số góc 0 và tung độ gốc `4e18`, đủ lớn để không bao giờ thắng mà tính giá trị vẫn không tràn.',
    },
  ],
};

export default content;
