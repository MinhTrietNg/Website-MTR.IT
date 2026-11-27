import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'modular-inverse',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Cộng, trừ, nhân đều lấy dư từng bước được, nhưng **phép chia thì không**. Để tính `x / a mod p`, ta thay chia `a` bằng nhân với **nghịch đảo modulo** của `a`: số `a^(-1)` thỏa `a * a^(-1) ≡ 1 (mod p)`. Giống như chia cho 2 chính là nhân với 0.5.',
        },
        {
          type: 'p',
          text: '**Điều kiện tồn tại:** `a` có nghịch đảo modulo `m` khi và chỉ khi `gcd(a, m) = 1`. Với `p` nguyên tố (như `10^9 + 7`), mọi `a` không chia hết cho `p` đều có nghịch đảo.',
        },
        {
          type: 'p',
          text: '**Định lý Fermat nhỏ:** `p` nguyên tố và `p` không chia hết `a` thì `a^(p-1) ≡ 1 (mod p)`. Tách `a^(p-1) = a * a^(p-2)`, suy ra **`a^(-1) = a^(p-2) mod p`**, tính bằng lũy thừa nhanh trong `O(log p)`.',
        },
        {
          type: 'p',
          text: 'Ví dụ `p = 7`, `a = 3`: `3^5 = 243 ≡ 5 (mod 7)`, và thật vậy `3 * 5 = 15 ≡ 1`. Khi đó `6 / 3 ≡ 6 * 5 = 30 ≡ 2 (mod 7)`, đúng bằng `6 / 3 = 2`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'p',
          text: '**Nghịch đảo của 1..n trong `O(n)`:** viết `p = (p / i) * i + (p % i)`, lấy theo modulo `p` rồi nhân hai vế với `i^(-1) * (p % i)^(-1)` được công thức `inv[i] = (p - p / i) * inv[p % i] % p`, với `inv[1] = 1`. Vì `p % i < i` nên `inv[p % i]` đã có sẵn.',
        },
        {
          type: 'table',
          headers: ['i', '1', '2', '3', '4', '5', '6'],
          rows: [
            ['inv[i] mod 7', '1', '4', '5', '2', '3', '6'],
            ['Kiểm tra i * inv[i]', '1', '8 ≡ 1', '15 ≡ 1', '8 ≡ 1', '15 ≡ 1', '36 ≡ 1'],
          ],
        },
        {
          type: 'p',
          text: '**Tính `C(n, k) mod p` trong `O(1)`** sau tiền xử lý `O(N)`:',
        },
        {
          type: 'steps',
          items: [
            'Tính `fact[i] = fact[i-1] * i % p` với `i` từ 1 đến `N`.',
            'Tính `invFact[N] = fact[N]^(p-2) mod p` bằng lũy thừa nhanh (chỉ một lần).',
            'Đi lùi: `invFact[i-1] = invFact[i] * i % p`, vì `1/(i-1)! = i / i!`.',
            'Trả lời: `C(n, k) = fact[n] * invFact[k] % p * invFact[n-k] % p`, bằng 0 nếu `k < 0` hoặc `k > n`.',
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
          title: 'Mẫu nên thuộc',
          text: 'Chuẩn bị sẵn khối `fact`/`invFact` ở đầu chương trình, kích thước bằng **giá trị lớn nhất có thể xuất hiện** trong `C(n, k)` (ví dụ `2n` hay `n + k`), không chỉ bằng `n` của đề.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Fermat chỉ đúng khi modulo **nguyên tố**; nếu `m` không nguyên tố (ví dụ `10^9`) thì phải dùng Euclid mở rộng và kiểm tra `gcd(a, m) = 1`. Khi `n >= p`, `fact[n]` chứa thừa số `p` nên bằng 0, công thức sai, cần định lý Lucas. Nghịch đảo của số chia hết cho `p` không tồn tại.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Giai thừa, nghịch đảo giai thừa và C(n, k) mod 1e9+7',
      source: `// Input: q, tiếp theo q dòng "n k" (0 <= n <= 1e6)
// Output: C(n, k) mod 1e9+7 cho từng truy vấn
#include <bits/stdc++.h>
using namespace std;
typedef long long ll;

const ll MOD = 1e9 + 7;
const int N = 1000000;
ll fact[N + 1], invFact[N + 1], inv[N + 1];

ll power(ll a, ll b) {
    ll res = 1;
    a %= MOD;
    while (b > 0) {
        if (b & 1) res = res * a % MOD;
        a = a * a % MOD;
        b >>= 1;
    }
    return res;
}

ll C(int n, int k) {
    if (k < 0 || k > n) return 0;
    return fact[n] * invFact[k] % MOD * invFact[n - k] % MOD;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    fact[0] = 1;
    for (int i = 1; i <= N; i++) fact[i] = fact[i - 1] * i % MOD;
    invFact[N] = power(fact[N], MOD - 2);  // Fermat: a^(p-2) là nghịch đảo
    for (int i = N; i >= 1; i--) invFact[i - 1] = invFact[i] * i % MOD;

    // Nghịch đảo của 1..N trong O(N), không cần lũy thừa (chỉ đúng khi MOD nguyên tố)
    inv[1] = 1;
    for (int i = 2; i <= N; i++) inv[i] = (MOD - MOD / i) * inv[MOD % i] % MOD;
    // Kiểm tra chéo: 1/i = (i-1)! / i!
    assert(inv[N] == fact[N - 1] * invFact[N] % MOD);

    int q;
    cin >> q;
    while (q--) {
        int n, k;
        cin >> n >> k;
        cout << C(n, k) << '\\n';
    }
    return 0;
}
`,
      explain:
        'Tiền xử lý `O(N + log p)`, mỗi truy vấn `O(1)`. Chỉ gọi lũy thừa nhanh một lần cho `invFact[N]`; gọi cho từng `i` cũng đúng nhưng chậm hơn `log p` lần. Mảng `inv[i] = (MOD - MOD / i) * inv[MOD % i] % MOD` cho nghịch đảo của mọi `1..N` trong `O(N)`; công thức này và định lý Fermat đều cần `MOD` nguyên tố. Khi modulo không nguyên tố (chỉ cần `gcd(a, m) = 1`), dùng Euclid mở rộng ở bài Euclid mở rộng và định lý thặng dư Trung Hoa.',
    },
  ],
};

export default content;
