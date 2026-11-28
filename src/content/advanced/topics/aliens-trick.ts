import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'aliens-trick',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài mẫu: chia dãy $n$ số dương thành **đúng** $k$ đoạn liên tiếp. Đoạn có tổng $w$ tốn $w^2$. Gọi $f(k)$ là tổng chi phí nhỏ nhất. Với tổng tiền tố $S$, quy hoạch động thông thường có thêm chiều số đoạn $c$:',
        },
        {
          type: 'math',
          tex: '\\begin{aligned} \\mathit{dp}[c][i] = \\min_{0 \\le j < i} \\bigl(&\\mathit{dp}[c-1][j]\\\\ &+ (S[i] - S[j])^2\\bigr) \\end{aligned}',
          caption: 'Quy hoạch động có chiều số đoạn',
        },
        {
          type: 'p',
          text: 'Dù tối ưu mỗi tầng bằng bao lồi đường thẳng, vẫn còn $k$ tầng nên mất $O(k n)$. Với $n = k = 2 \\cdot 10^5$ thì quá chậm. Aliens trick bỏ hẳn chiều $c$.',
        },
        {
          type: 'p',
          text: 'Cách làm: **phạt** mỗi đoạn thêm một hằng số $\\lambda$ và bỏ giới hạn số đoạn. Bài mới chỉ còn một chiều, giải bằng bao lồi đường thẳng trong $O(n)$:',
        },
        {
          type: 'math',
          tex: 'g(\\lambda) = \\min_{1 \\le c \\le n} \\bigl(f(c) + \\lambda c\\bigr)',
          caption: 'Bài có phạt, không giới hạn số đoạn',
        },
        {
          type: 'p',
          text: '$\\lambda$ càng lớn thì đoạn càng đắt, nên số đoạn tối ưu càng ít. Ta tìm $\\lambda$ sao cho $k$ là một số đoạn tối ưu. Khi đó $g(\\lambda) = f(k) + \\lambda k$, nên $f(k) = g(\\lambda) - \\lambda k$.',
        },
        {
          type: 'p',
          text: 'Điều kiện để luôn tìm được $\\lambda$ như vậy: $f$ **lồi**, tức $f(c-1) - f(c) \\ge f(c) - f(c+1)$ với mọi $c$. Khi đó $k$ tối ưu đúng khi $f(k) - f(k+1) \\le \\lambda \\le f(k-1) - f(k)$.',
        },
        {
          type: 'p',
          text: 'Hình dung các điểm $(c, f(c))$ nằm trên một đường gấp khúc lồi. Một đường thẳng hệ số góc $-\\lambda$ đẩy từ dưới lên sẽ chạm đường gấp khúc tại điểm $c$ tối ưu. Nếu $f$ không lồi, có những $k$ không đường thẳng nào chạm tới.',
        },
        {
          type: 'p',
          text: 'Bài mẫu có $f$ lồi. Chi phí $(S[i] - S[j])^2$ thỏa bất đẳng thức tứ giác, và đây là kết quả đã biết: chi phí thỏa bất đẳng thức tứ giác thì $f$ lồi theo số đoạn. Với bài lạ, hãy kiểm tra bằng vét cạn trước khi dùng.',
        },
        {
          type: 'p',
          text: 'Ví dụ: $a = [1, 2, 3, 4]$. Ta có $f(1) = 100$, $f(2) = 52$ (chia $[1, 2, 3]$ và $[4]$), $f(3) = 34$, $f(4) = 30$. Các hiệu liên tiếp là $48, 18, 4$, giảm dần nên $f$ lồi.',
        },
        {
          type: 'p',
          text: 'Bảng dưới tính $f(c) + \\lambda c$ với vài $\\lambda$. Hai cột cuối là số đoạn tối ưu ít nhất và nhiều nhất.',
        },
        {
          type: 'table',
          headers: ['$\\lambda$', '$c = 1$', '$c = 2$', '$c = 3$', '$c = 4$', '$g(\\lambda)$', 'Ít nhất', 'Nhiều nhất'],
          rows: [
            ['0', '100', '52', '34', '30', '30', '4', '4'],
            ['4', '104', '60', '46', '46', '46', '3', '4'],
            ['10', '110', '72', '64', '70', '64', '3', '3'],
            ['17', '117', '86', '85', '98', '85', '3', '3'],
            ['18', '118', '88', '88', '102', '88', '2', '3'],
            ['20', '120', '92', '94', '110', '92', '2', '2'],
            ['48', '148', '148', '178', '222', '148', '1', '2'],
          ],
        },
        {
          type: 'p',
          text: 'Cần $k = 2$. Số nguyên $\\lambda$ nhỏ nhất có số đoạn ít nhất không quá $2$ là $\\lambda = 18$. Khi đó $f(2) = 88 - 18 \\cdot 2 = 52$, đúng. Chú ý dòng $\\lambda = 18$: hai số đoạn $2$ và $3$ cho cùng giá trị $88$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Viết hàm `solve(lam)`, với `lam` là $\\lambda$: quy hoạch động một chiều, mỗi đoạn tốn thêm $\\lambda$. Hàm trả về cặp (chi phí nhỏ nhất, số đoạn **ít nhất** đạt chi phí đó).',
            'Tìm kiếm nhị phân số nguyên $\\lambda$ nhỏ nhất trong $[0, S[n]^2]$ mà số đoạn trả về không quá $k$. Với $\\lambda = S[n]^2$, một đoạn luôn tốt nhất nên khoảng tìm đủ rộng.',
            'Đáp án là $g(\\lambda) - \\lambda k$. Trừ $\\lambda k$, không trừ $\\lambda$ nhân số đoạn mà hàm trả về, vì hai số này có thể khác nhau khi hòa.',
          ],
        },
        {
          type: 'p',
          text: 'Vì sao $\\lambda$ nguyên là đủ: $f$ nhận giá trị nguyên nên hai đầu khoảng $[f(k) - f(k+1),\\ f(k-1) - f(k)]$ đều nguyên.',
        },
        {
          type: 'p',
          text: 'Vì sao phải đếm ít nhất khi hòa: gọi $c_{\\min}(\\lambda)$ và $c_{\\max}(\\lambda)$ là số đoạn tối ưu ít nhất và nhiều nhất. Với $\\lambda$ nguyên, luôn có $c_{\\max}(\\lambda) = c_{\\min}(\\lambda - 1)$. Bảng trên cho thấy điều này: $c_{\\max}(18) = 3 = c_{\\min}(17)$.',
        },
        {
          type: 'p',
          text: 'Gọi $\\lambda^*$ là giá trị tìm được. Theo cách tìm, $c_{\\min}(\\lambda^*) \\le k$ và $c_{\\min}(\\lambda^* - 1) > k$. Vậy $c_{\\min}(\\lambda^*) \\le k < c_{\\max}(\\lambda^*)$, nên $k$ là một số đoạn tối ưu tại $\\lambda^*$.',
        },
        {
          type: 'p',
          text: 'Nếu đếm nhiều nhất khi hòa thì lập luận này vỡ. Ví dụ $a = [1, 1, 1, 1]$, $k = 3$: $f = 16, 8, 6, 4$. Tại $\\lambda = 2$, cả $3$ số đoạn $2, 3, 4$ cùng cho $12$. Trả về $4$ đoạn sẽ đẩy tìm kiếm sang $\\lambda = 3$, nơi chỉ $2$ đoạn tối ưu, và đáp án thành $14 - 3 \\cdot 3 = 5$ thay vì $6$.',
        },
        {
          type: 'p',
          text: 'Trong `solve`, dùng bao lồi đường thẳng như bài Convex Hull Trick. Mỗi đường mang thêm số đoạn $c$. Coi $c$ như một lượng vô cùng bé cộng vào tung độ gốc: so sánh giá trị trước, bằng nhau thì so số đoạn. Hàm loại đường thừa cũng so sánh theo cách đó, nếu không đường có số đoạn ít hơn có thể bị bỏ nhầm.',
        },
        {
          type: 'table',
          headers: ['Cách', 'Thời gian', 'Điều kiện'],
          rows: [
            ['Quy hoạch động hai chiều', '$O(k n^2)$', 'Không'],
            ['Mỗi tầng dùng bao lồi đường thẳng', '$O(k n)$', 'Hệ số góc đơn điệu'],
            ['Mỗi tầng chia để trị', '$O(k n \\log n)$', 'Điểm cắt tối ưu đơn điệu'],
            ['Aliens và bao lồi đường thẳng', '$O(n \\log S[n]^2)$', '$f$ lồi theo số đoạn'],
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
          title: 'Nhận ra bài',
          text: 'Dấu hiệu: bài bắt chọn **đúng** $k$ thứ (đoạn, nhóm, cạnh, quả bóng), bỏ ràng buộc $k$ thì quy hoạch động nhanh hẳn. Viết vét cạn tính $f(1), f(2), \\ldots$ trên test nhỏ và xem các hiệu liên tiếp có không tăng hay không. Bài lấy max thì $f$ phải lõm; khi đó trừ $\\lambda$ cho mỗi nhóm thay vì cộng, hoặc đổi dấu cả bài.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quy ước hòa phải khớp với hướng tìm kiếm nhị phân. Đếm ít nhất thì tìm $\\lambda$ nhỏ nhất có số đoạn $\\le k$; đếm nhiều nhất thì tìm $\\lambda$ lớn nhất có số đoạn $\\ge k$. Trộn hai quy ước sẽ sai trên test có hòa, như dòng $\\lambda = 18$ ở bảng trên. Ước lượng giá trị lớn nhất của $\\lambda$ và của $g(\\lambda)$ để tránh tràn `long long`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Chia dãy thành đúng k đoạn, Aliens trick và bao lồi đường thẳng',
      source: `// Input: n k, rồi n số a[i] (1 <= k <= n <= 2e5, 1 <= a[i] <= 1000)
// Output: min tổng (tổng đoạn)^2 khi chia dãy thành đúng k đoạn liên tiếp
#include <bits/stdc++.h>
using namespace std;
typedef long long ll;

int n, k;
vector<ll> S;

// giá trị kèm số đoạn; so sánh giá trị trước, hoà thì ít đoạn hơn là nhỏ hơn
struct Val {
    ll v; int c;
    bool operator<=(const Val& o) const { return v != o.v ? v < o.v : c <= o.c; }
};
// đường y = m*x + b, c là số đoạn đi kèm (coi như cộng vô cùng bé vào b)
struct Line {
    ll m, b; int c;
    Val at(ll x) const { return {m * x + b, c}; }
};

// l2 thừa nếu giao(l1, l3) không ở bên phải giao(l1, l2); cần m1 > m2 > m3
bool bad(const Line& l1, const Line& l2, const Line& l3) {
    __int128 L = (__int128)(l3.b - l1.b) * (l1.m - l2.m);
    __int128 R = (__int128)(l2.b - l1.b) * (l1.m - l3.m);
    if (L != R) return L < R;
    // phần chính bằng nhau: so phần số đoạn
    return (__int128)(l3.c - l1.c) * (l1.m - l2.m) <= (__int128)(l2.c - l1.c) * (l1.m - l3.m);
}

// mỗi đoạn tốn thêm lam; trả về (chi phí nhỏ nhất, số đoạn ít nhất đạt chi phí đó)
Val solve(ll lam) {
    deque<Line> dq;
    dq.push_back({0, 0, 0}); // j = 0: dp = 0, 0 đoạn
    Val cur{0, 0};
    for (int i = 1; i <= n; i++) {
        ll x = S[i];
        while (dq.size() >= 2 && dq[1].at(x) <= dq[0].at(x)) dq.pop_front();
        Val best = dq[0].at(x);
        cur = {best.v + x * x + lam, best.c + 1};
        Line nw = {-2 * S[i], cur.v + S[i] * S[i], cur.c}; // S tăng ngặt nên m giảm ngặt
        while (dq.size() >= 2 && bad(dq[dq.size() - 2], dq.back(), nw)) dq.pop_back();
        dq.push_back(nw);
    }
    return cur;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> k;
    S.assign(n + 1, 0);
    for (int i = 1; i <= n; i++) { ll v; cin >> v; S[i] = S[i - 1] + v; }
    // tìm lam nhỏ nhất để số đoạn ít nhất <= k; lam = S[n]^2 chắc chắn cho 1 đoạn
    ll lo = 0, hi = S[n] * S[n];
    while (lo < hi) {
        ll mid = lo + (hi - lo) / 2;
        if (solve(mid).c <= k) hi = mid;
        else lo = mid + 1;
    }
    cout << solve(lo).v - lo * k << "\\n"; // trừ lam * k, không phải lam * (số đoạn)
    return 0;
}
`,
      explain:
        'Mỗi lần gọi `solve` mất $O(n)$, tìm kiếm nhị phân gọi khoảng $\\log_2 S[n]^2 \\le 56$ lần, nên tổng là $O(n \\log S[n]^2)$. Với giới hạn trong đề, $S[n]^2 \\le 4 \\cdot 10^{16}$ và mọi giá trị trung gian dưới $2 \\cdot 10^{17}$, vừa `long long`; phép nhân chéo trong `bad` dùng `__int128`.',
    },
  ],
};

export default content;
