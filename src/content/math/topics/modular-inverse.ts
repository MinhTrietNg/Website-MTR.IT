import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'modular-inverse',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Phép cộng, trừ, nhân đều lấy dư từng bước được, nhưng phép chia thì không. Muốn tính $x / a$ theo modulo $p$, ta nhân $x$ với **nghịch đảo modulo** của $a$. Đó là số $a^{-1}$ sao cho $a \\cdot a^{-1}$ chia $p$ dư 1.',
        },
        {
          type: 'p',
          text: 'Số dư khi chia $x$ cho $p$ ký hiệu là $x \\bmod p$. Hai số $a$ và $b$ có cùng số dư khi chia cho $p$ thì viết $a \\equiv b \\pmod{p}$, đọc là $a$ đồng dư với $b$ theo modulo $p$. Như vậy $a^{-1}$ là số thỏa mãn $a \\cdot a^{-1} \\equiv 1 \\pmod{p}$.',
        },
        {
          type: 'p',
          text: 'Số $a$ có nghịch đảo modulo $m$ khi và chỉ khi $\\gcd(a, m) = 1$, tức ƯCLN của $a$ và $m$ bằng 1. Khi $p$ là số nguyên tố, ví dụ $p = 10^9 + 7$, mọi $a$ không chia hết cho $p$ đều có nghịch đảo.',
        },
        {
          type: 'p',
          text: '**Định lý Fermat nhỏ**: nếu $p$ nguyên tố và $a$ không chia hết cho $p$ thì $a^{p-1} \\equiv 1 \\pmod{p}$. Tách $a^{p-1} = a \\cdot a^{p-2}$, ta được:',
        },
        {
          type: 'math',
          tex: 'a^{-1} \\equiv a^{p-2} \\pmod{p}',
          caption: 'Nghịch đảo theo định lý Fermat nhỏ',
        },
        {
          type: 'p',
          text: 'Giá trị $a^{p-2} \\bmod p$ tính bằng lũy thừa nhanh trong $O(\\log p)$. Vì $2^{30} \\approx 10^9$, với $p = 10^9 + 7$ thì $\\log p$ (cơ số 2) chỉ khoảng 30.',
        },
        {
          type: 'p',
          text: 'Ví dụ với $p = 7$ và $a = 3$, ta có $3^5 = 243$ và $243 \\bmod 7 = 5$. Kiểm tra lại: $3 \\cdot 5 = 15 \\equiv 1 \\pmod{7}$. Khi đó $6 / 3$ theo modulo 7 là $6 \\cdot 5 = 30 \\equiv 2 \\pmod{7}$, đúng bằng $6 / 3 = 2$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'p',
          text: 'Nghịch đảo của mọi số từ 1 đến $n$, với $n < p$ và $p$ nguyên tố, tính được trong $O(n)$. Điều kiện $i < p$ bảo đảm $i$ không chia hết cho $p$ và $p \\bmod i \\ne 0$ khi $i \\ge 2$. Viết $p = \\lfloor p/i \\rfloor \\cdot i + (p \\bmod i)$, với $\\lfloor x \\rfloor$ là phần nguyên của $x$, tức làm tròn xuống; trong C++ là `p / i` với số nguyên dương.',
        },
        {
          type: 'p',
          text: 'Vế trái $p$ chia hết cho $p$, nên $\\lfloor p/i \\rfloor \\cdot i + (p \\bmod i) \\equiv 0 \\pmod{p}$. Nhân hai vế với $i^{-1} \\cdot (p \\bmod i)^{-1}$ rồi chuyển vế. Gọi $\\mathit{inv}[x]$ là nghịch đảo của $x$ theo modulo $p$, ta được:',
        },
        {
          type: 'math',
          tex: '\\mathit{inv}[i] \\equiv -\\lfloor p/i \\rfloor \\cdot \\mathit{inv}[p \\bmod i] \\pmod{p}',
          caption: 'Nghịch đảo của mọi số từ 1 đến n',
        },
        {
          type: 'p',
          text: 'Code dùng $p - \\lfloor p/i \\rfloor$ thay cho số âm $-\\lfloor p/i \\rfloor$. Trong code mẫu, $p$ là hằng `MOD`, giá trị đầu là $\\mathit{inv}[1] = 1$ và $\\mathit{inv}[i]$ được tính bằng câu lệnh: `inv[i] = (MOD - MOD / i) * inv[MOD % i] % MOD`.',
        },
        {
          type: 'p',
          text: 'Vì $p \\bmod i < i$ nên $\\mathit{inv}[p \\bmod i]$ luôn được tính trước $\\mathit{inv}[i]$. Bảng dưới kiểm tra với $p = 7$.',
        },
        {
          type: 'table',
          headers: ['$i$', '$\\mathit{inv}[i]$', 'Kiểm tra $(i \\cdot \\mathit{inv}[i]) \\bmod 7$'],
          rows: [
            ['1', '1', '$1 \\bmod 7 = 1$'],
            ['2', '4', '$8 \\bmod 7 = 1$'],
            ['3', '5', '$15 \\bmod 7 = 1$'],
            ['4', '2', '$8 \\bmod 7 = 1$'],
            ['5', '3', '$15 \\bmod 7 = 1$'],
            ['6', '6', '$36 \\bmod 7 = 1$'],
          ],
        },
        {
          type: 'p',
          text: 'Số cách chọn $k$ phần tử từ $n$ phần tử ký hiệu là $\\binom{n}{k}$ (SGK viết $C_n^k$), với $n!$ là tích $1 \\cdot 2 \\cdots n$:',
        },
        {
          type: 'math',
          tex: '\\binom{n}{k} = \\frac{n!}{k! \\, (n-k)!}',
          caption: 'Công thức tổ hợp',
        },
        {
          type: 'p',
          text: 'Gọi $N$ là giá trị lớn nhất của $n$ trong các truy vấn. Sau tiền xử lý $O(N + \\log p)$, mỗi giá trị $\\binom{n}{k} \\bmod p$ tính được trong $O(1)$:',
        },
        {
          type: 'steps',
          items: [
            'Tính `fact[i] = fact[i - 1] * i % MOD` với $i$ từ 1 đến $N$, bắt đầu từ $\\mathit{fact}[0] = 1$.',
            'Tính $\\mathit{invFact}[N] = \\mathit{fact}[N]^{p-2} \\bmod p$ bằng lũy thừa nhanh, chỉ một lần.',
            'Đi lùi theo `invFact[i - 1] = invFact[i] * i % MOD`, vì $1/(i-1)! = i/i!$.',
            'Trả lời mỗi truy vấn theo công thức dưới đây; trả về 0 khi $k < 0$ hoặc $k > n$.',
          ],
        },
        {
          type: 'math',
          tex: '\\begin{aligned} \\binom{n}{k} &\\equiv \\mathit{fact}[n] \\cdot \\mathit{invFact}[k] \\\\ &\\quad \\cdot \\mathit{invFact}[n-k] \\pmod{p} \\end{aligned}',
          caption: 'Trả lời một truy vấn',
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
          text: 'Chuẩn bị sẵn hai mảng $\\mathit{fact}$ và $\\mathit{invFact}$ ở đầu chương trình. Số phần tử của mỗi mảng phải lớn hơn giá trị lớn nhất có thể đứng ở vị trí $n$ của $\\binom{n}{k}$, ví dụ $2n$ hay $n + k$. Giá trị này có thể lớn hơn $n$ của đề.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Định lý Fermat chỉ dùng được khi modulo là số nguyên tố. Với $m$ không nguyên tố, ví dụ $m = 10^9$, phải dùng Euclid mở rộng và kiểm tra $\\gcd(a, m) = 1$. Khi $n \\ge p$, $\\mathit{fact}[n]$ bằng 0 vì chứa thừa số $p$; dùng định lý Lucas ở mục Nâng cao của bài Tổ hợp, chỉnh hợp và tam giác Pascal. Số chia hết cho $p$ không có nghịch đảo.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Giai thừa, nghịch đảo giai thừa và tổ hợp modulo 10⁹ + 7',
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

    // Nghịch đảo của 1..N trong O(N), không cần lũy thừa (cần MOD nguyên tố, N < MOD).
    // Mảng inv chỉ để minh họa và kiểm tra chéo; bài thật có thể bỏ để tiết kiệm 8 MB.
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
        'Tiền xử lý mất $O(N + \\log p)$, mỗi truy vấn $O(1)$: lũy thừa nhanh chỉ gọi một lần cho `invFact[N]`, vì gọi cho từng $i$ chậm hơn khoảng $\\log p$ lần. Nghịch đảo của mọi số từ 1 đến $N$ tính được trong $O(N)$ bằng câu lệnh `inv[i] = (MOD - MOD / i) * inv[MOD % i] % MOD`. Công thức này và định lý Fermat đều cần `MOD` nguyên tố. Khi modulo không nguyên tố mà vẫn có $\\gcd(a, m) = 1$, dùng thuật toán Euclid mở rộng (xem bài Euclid mở rộng, phương trình Diophantine và định lý thặng dư Trung Hoa).',
    },
  ],
};

export default content;
