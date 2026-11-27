import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'extended-euclid-crt',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Thuật toán Euclid tìm $g = \\gcd(a, b)$, tức ƯCLN của $a$ và $b$. **Thuật toán Euclid mở rộng** tìm thêm hai số nguyên $x$, $y$ sao cho $a x + b y = g$.',
        },
        {
          type: 'p',
          text: 'Giả sử đệ quy đã cho $x_1$, $y_1$ với $b x_1 + (a \\bmod b) y_1 = g$, trong đó $a \\bmod b$ là số dư khi chia $a$ cho $b$. Thay $a \\bmod b = a - \\lfloor a/b \\rfloor \\cdot b$, với $\\lfloor a/b \\rfloor$ là phần nguyên của $a/b$, rồi gom các số hạng theo $a$ và $b$:',
        },
        {
          type: 'math',
          tex: '\\begin{aligned} g &= b x_1 + (a - \\lfloor a/b \\rfloor \\cdot b) y_1 \\\\ &= a y_1 + b (x_1 - \\lfloor a/b \\rfloor \\cdot y_1) \\end{aligned}',
          caption: 'Biến đổi đẳng thức của lần gọi đệ quy',
        },
        {
          type: 'p',
          text: 'Đối chiếu với $a x + b y = g$, ta chọn được:',
        },
        {
          type: 'math',
          tex: 'x = y_1, \\quad y = x_1 - \\lfloor a/b \\rfloor \\cdot y_1',
          caption: 'Hệ số của Euclid mở rộng',
        },
        {
          type: 'p',
          text: 'Với $a = 30$, $b = 18$ ta có $g = 6$ và $30 \\cdot (-1) + 18 \\cdot 2 = 6$. Từ đây giải được ba loại bài: phương trình $a x + b y = c$, đồng dư $a x \\equiv b \\pmod{m}$ và nghịch đảo modulo khi $m$ không nguyên tố. Ký hiệu $u \\equiv v \\pmod{m}$ nghĩa là $u$ và $v$ có cùng số dư khi chia cho $m$. Với $m$ không nguyên tố, định lý Fermat nhỏ không dùng được.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'p',
          text: 'Bảng dưới chạy tay với $a = 30$, $b = 18$. Đọc từ trên xuống là thứ tự trả về của đệ quy, bắt đầu từ lần gọi có $b = 0$. Mỗi hàng lấy $x_1$, $y_1$ là $x$, $y$ của hàng ngay trên rồi tính theo công thức ở phần Ý tưởng.',
        },
        {
          type: 'table',
          headers: ['$a$', '$b$', '$\\lfloor a/b \\rfloor$', '$x$', '$y$'],
          rows: [
            ['6', '0', '—', '1', '0'],
            ['12', '6', '2', '0', '1'],
            ['18', '12', '1', '1', '$-1$'],
            ['30', '18', '1', '$-1$', '2'],
          ],
        },
        {
          type: 'p',
          text: 'Kiểm tra ở hàng cuối: $30 \\cdot (-1) + 18 \\cdot 2 = 6$.',
        },
        {
          type: 'list',
          items: [
            '**Phương trình Diophantine**: phương trình $a x + b y = c$ có nghiệm nguyên khi và chỉ khi $g \\mid c$, tức $c$ chia hết cho $g$. Một nghiệm là $x_0 = x \\cdot c/g$, $y_0 = y \\cdot c/g$. Mọi nghiệm có dạng $x_0 + k \\cdot b/g$ và $y_0 - k \\cdot a/g$ với $k$ nguyên. Ví dụ $30x + 18y = 12$ có $x_0 = -2$, $y_0 = 4$; nghiệm có $x \\ge 0$ nhỏ nhất là $x = 1$, $y = -1$.',
            '**Đồng dư tuyến tính**: với $a x \\equiv b \\pmod{m}$, đặt $g = \\gcd(a, m)$. Nếu $g \\nmid b$, tức $b$ không chia hết cho $g$, thì vô nghiệm. Ngược lại chia cả $a$, $b$, $m$ cho $g$, rồi nhân $b/g$ với nghịch đảo của $a/g$ theo modulo $m/g$ để được $x$.',
            '**Nghịch đảo modulo**: $a^{-1}$ theo modulo $m$ tồn tại khi và chỉ khi $\\gcd(a, m) = 1$. Giải $a x + m y = 1$, kết quả là $x$ đưa về đoạn $[0, m - 1]$.',
            '**Định lý thặng dư Trung Hoa (CRT, mở rộng VOI)**: ghép lần lượt từng cặp $x \\equiv r_1 \\pmod{m_1}$ và $x \\equiv r_2 \\pmod{m_2}$. Viết $x = r_1 + m_1 t$ thì cần $m_1 t \\equiv r_2 - r_1 \\pmod{m_2}$, đúng là bài đồng dư tuyến tính ở trên. Hệ có nghiệm khi $\\gcd(m_1, m_2) \\mid (r_2 - r_1)$, và modulo mới là BCNN của $m_1$ và $m_2$. Ví dụ $x \\equiv 2 \\pmod{3}$, $x \\equiv 3 \\pmod{5}$, $x \\equiv 2 \\pmod{7}$ cho $x \\equiv 23 \\pmod{105}$.',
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
          text: 'Nghiệm $x$ từ Euclid mở rộng có thể âm; đưa về không âm bằng `((x % m) + m) % m`. Khi ghép CRT, các tích như $m_1 t$ có thể vượt $10^{18}$, nên nhân qua `__int128`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên kiểm tra $g \\mid c$, hay $g \\mid (r_2 - r_1)$ khi ghép CRT, thì sẽ in nghiệm sai cho bài vô nghiệm. Khi các modulo không nguyên tố cùng nhau, modulo mới là BCNN của chúng, không phải tích. Lấy nghịch đảo bằng Fermat nhỏ $a^{m-2}$ khi $m$ không nguyên tố là sai.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Euclid mở rộng: giải ax + by = c',
      source: `// Input: a b c (1 <= a, b <= 1e9, |c| <= 1e9)
// Output: NO nếu vô nghiệm, ngược lại nghiệm có x >= 0 nhỏ nhất
#include <bits/stdc++.h>
using namespace std;

// trả về g = gcd(a, b) và tìm x, y với a*x + b*y = g
long long extgcd(long long a, long long b, long long &x, long long &y) {
    if (b == 0) { x = 1; y = 0; return a; }
    long long x1, y1;
    long long g = extgcd(b, a % b, x1, y1);
    x = y1;
    y = x1 - (a / b) * y1; // thay a mod b = a - (a/b)*b
    return g;
}

int main() {
    long long a, b, c;
    cin >> a >> b >> c;
    long long x, y;
    long long g = extgcd(a, b, x, y);
    if (c % g != 0) { cout << "NO\\n"; return 0; }
    long long x0 = x * (c / g);        // một nghiệm bất kỳ
    long long step = b / g;            // x thay đổi theo bước b/g
    long long bestX = ((x0 % step) + step) % step;
    long long bestY = (c - a * bestX) / b;
    cout << bestX << " " << bestY << "\\n";
    return 0;
}`,
      explain:
        'Độ phức tạp $O(\\log \\min(a, b))$. Toán tử `%` của C++ giữ dấu của số bị chia, nên nghiệm được đưa về không âm bằng hai lần lấy dư: `((x0 % step) + step) % step`.',
    },
    {
      title: 'Mở rộng VOI: ghép hệ đồng dư (CRT tổng quát)',
      source: `// Input: n, sau đó n dòng r m (0 <= r < m, lcm các m <= 1e18)
// Output: x nhỏ nhất không âm thỏa mọi đồng dư, hoặc -1
#include <bits/stdc++.h>
using namespace std;
typedef long long ll;
typedef __int128 i128;

ll extgcd(ll a, ll b, ll &x, ll &y) {
    if (b == 0) { x = 1; y = 0; return a; }
    ll x1, y1, g = extgcd(b, a % b, x1, y1);
    x = y1; y = x1 - (a / b) * y1;
    return g;
}

int main() {
    int n;
    cin >> n;
    ll r = 0, m = 1; // đang có x ≡ r (mod m)
    for (int i = 0; i < n; i++) {
        ll r2, m2;
        cin >> r2 >> m2;
        ll p, q;
        ll g = extgcd(m, m2, p, q); // m*p ≡ g (mod m2)
        ll diff = r2 - r;
        if (diff % g != 0) { cout << -1 << "\\n"; return 0; }
        ll mod2 = m2 / g;
        // t = (diff/g) * p mod (m2/g), nhân bằng __int128 để không tràn
        ll t = (ll)((i128)(diff / g) * p % mod2);
        if (t < 0) t += mod2;
        ll newM = m / g * m2; // lcm(m, m2)
        r = (ll)(((i128)r + (i128)m * t) % newM);
        m = newM;
    }
    cout << r << "\\n";
    return 0;
}`,
      explain:
        'Mỗi lần ghép tốn $O(\\log m)$, cả hệ mất $O(n \\log M)$, với $M$ là modulo sau cùng. Hai chỗ cần chú ý: kiểm tra `diff % g != 0` để phát hiện vô nghiệm, và nhân qua `__int128`.',
    },
  ],
};

export default content;
