import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'extended-euclid-crt',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Thuật toán Euclid tìm `g = gcd(a, b)`. Bản **mở rộng** tìm thêm hai số nguyên `x, y` sao cho `a·x + b·y = g`. Mấu chốt: nếu đã có `b·x1 + (a mod b)·y1 = g` thì thay `a mod b = a − (a/b)·b` sẽ được `x = y1`, `y = x1 − (a/b)·y1`.',
        },
        {
          type: 'p',
          text: 'Ví dụ `a = 30, b = 18`: `g = 6` và `30·(−1) + 18·2 = 6`. Từ đây giải được ba loại bài: phương trình `a·x + b·y = c`, đồng dư `a·x ≡ b (mod m)`, và nghịch đảo modulo khi `m` **không** nguyên tố (khi đó không dùng được Fermat nhỏ).',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'table',
          headers: ['a', 'b', 'a / b', 'x', 'y', 'Kiểm tra a·x + b·y'],
          rows: [
            ['6', '0', '—', '1', '0', '6'],
            ['12', '6', '2', '0', '1 − 2·0 = 1', '0 + 6 = 6'],
            ['18', '12', '1', '1', '0 − 1·1 = −1', '18 − 12 = 6'],
            ['30', '18', '1', '−1', '1 − 1·(−1) = 2', '−30 + 36 = 6'],
          ],
        },
        {
          type: 'steps',
          items: [
            '**Phương trình Diophantine `a·x + b·y = c`:** có nghiệm nguyên khi và chỉ khi `g | c`. Một nghiệm là `x0 = x·(c/g)`, `y0 = y·(c/g)`. Mọi nghiệm: `x = x0 + k·(b/g)`, `y = y0 − k·(a/g)` với `k` nguyên. Ví dụ `30x + 18y = 12`: `x0 = −2, y0 = 4`; nghiệm có `x ≥ 0` nhỏ nhất là `x = 1, y = −1`.',
            '**Đồng dư `a·x ≡ b (mod m)`:** đặt `g = gcd(a, m)`. Nếu `g` không chia hết `b` thì vô nghiệm. Ngược lại chia cả ba số cho `g`, rồi `x ≡ (b/g) · nghịch đảo của (a/g) theo modulo (m/g)`.',
            '**Nghịch đảo `a^(−1) mod m`:** tồn tại khi và chỉ khi `gcd(a, m) = 1`. Giải `a·x + m·y = 1`, kết quả là `x` đưa về đoạn `[0, m − 1]`.',
            '**Mở rộng VOI — Định lý thặng dư Trung Hoa (CRT):** ghép lần lượt từng cặp `x ≡ r1 (mod m1)`, `x ≡ r2 (mod m2)`. Viết `x = r1 + m1·t`, cần `m1·t ≡ r2 − r1 (mod m2)`: đây chính là đồng dư tuyến tính ở trên. Có nghiệm khi `gcd(m1, m2) | (r2 − r1)`; modulo mới là `lcm(m1, m2)`. Ví dụ `x ≡ 2 (mod 3)`, `x ≡ 3 (mod 5)`, `x ≡ 2 (mod 7)` cho `x ≡ 23 (mod 105)`.',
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
          text: 'Nghiệm `x` từ Euclid mở rộng có thể âm; đưa về không âm bằng `((x % m) + m) % m`. Khi ghép CRT, các tích như `m1 · t` có thể vượt `10^18`, hãy nhân qua `__int128`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên kiểm tra `g | c` (hoặc `g | (r2 − r1)`) nên in ra nghiệm sai cho bài vô nghiệm. Khi các modulo không nguyên tố cùng nhau, modulo mới là `lcm` chứ **không** phải tích. Dùng Fermat nhỏ `a^(m−2)` để lấy nghịch đảo khi `m` không nguyên tố là sai.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Euclid mở rộng: giải a·x + b·y = c',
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
      explain: 'Độ phức tạp `O(log min(a, b))`. Chú ý đưa `x` về không âm bằng phép modulo hai lần vì toán tử `%` của C++ giữ dấu của số bị chia.',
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
      explain: 'Mỗi lần ghép tốn `O(log m)`, cả hệ là `O(n log M)`. Điểm mấu chốt: kiểm tra `g | (r2 − r)` và nhân qua `__int128`.',
    },
  ],
};

export default content;
