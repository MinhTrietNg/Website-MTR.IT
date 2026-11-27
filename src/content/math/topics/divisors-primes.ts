import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'divisors-primes',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Số $d$ là **ước** của $n$ nếu $n$ chia hết cho $d$. Trong C++, điều kiện này viết là `n % d == 0`.',
        },
        {
          type: 'p',
          text: 'Ước luôn đi theo cặp: nếu $d$ là ước của $n$ thì $n/d$ cũng là ước của $n$. Ví dụ $n = 36$ có các cặp ước $(1, 36)$, $(2, 18)$, $(3, 12)$, $(4, 9)$, $(6, 6)$. Trong mỗi cặp, số nhỏ hơn không vượt quá căn bậc hai của 36, tức $\\sqrt{36} = 6$. Vì vậy chỉ cần thử $d$ từ 1 đến $\\sqrt{n}$.',
        },
        {
          type: 'p',
          text: 'Số **nguyên tố** là số lớn hơn 1 chỉ có hai ước là 1 và chính nó. Để kiểm tra $n$ có nguyên tố không, thử chia $n$ cho mọi $d$ từ 2 đến $\\sqrt{n}$. Nếu không lần chia nào hết thì $n$ là số nguyên tố.',
        },
        {
          type: 'p',
          text: 'Chia thử như vậy cũng giúp **phân tích ra thừa số nguyên tố**, tức viết $n$ thành tích các lũy thừa của số nguyên tố. Ví dụ $12 = 2^2 \\cdot 3$. Tổng quát, giả sử $n$ phân tích được thành:',
        },
        {
          type: 'math',
          tex: 'n = p_1^{a_1} \\cdot p_2^{a_2} \\cdots p_k^{a_k}',
          caption: 'Phân tích n ra thừa số nguyên tố',
        },
        {
          type: 'p',
          text: 'Ở đây $p_1, p_2, \\dots, p_k$ là các số nguyên tố khác nhau. Khi đó số ước của $n$ bằng $(a_1 + 1)(a_2 + 1) \\cdots (a_k + 1)$. Tổng các ước của $n$ bằng tích của $k$ thừa số dạng $1 + p_i + p_i^2 + \\cdots + p_i^{a_i}$, với $i$ từ 1 đến $k$.',
        },
        {
          type: 'p',
          text: 'Với $n = 12 = 2^2 \\cdot 3$, số ước là $3 \\cdot 2 = 6$ và tổng các ước là $(1 + 2 + 4)(1 + 3) = 28$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Để phân tích $n$, cho $d$ chạy từ 2 trong khi $d^2 \\le n$. Nếu $n$ chia hết cho $d$ thì chia $n$ cho $d$ liên tục và đếm số lần chia được. Số lần đó là số mũ của $d$.',
            'Hết vòng lặp, nếu $n > 1$ thì phần còn lại của $n$ là một số nguyên tố với số mũ 1.',
          ],
        },
        {
          type: 'p',
          text: 'Tích $1 \\cdot 2 \\cdots n$ gọi là $n$ giai thừa, ký hiệu $n!$. Phần nguyên của $x$, tức $x$ làm tròn xuống, ký hiệu là $\\lfloor x \\rfloor$. **Công thức Legendre** cho số mũ của số nguyên tố $p$ trong $n!$:',
        },
        {
          type: 'math',
          tex: '\\left\\lfloor \\frac{n}{p} \\right\\rfloor + \\left\\lfloor \\frac{n}{p^2} \\right\\rfloor + \\left\\lfloor \\frac{n}{p^3} \\right\\rfloor + \\cdots',
          caption: 'Công thức Legendre',
        },
        {
          type: 'p',
          text: 'Số chữ số 0 tận cùng của $n!$ bằng số mũ của 5 trong $n!$, vì thừa số 2 luôn nhiều hơn thừa số 5. Ví dụ $100!$ có $\\lfloor 100/5 \\rfloor + \\lfloor 100/25 \\rfloor = 20 + 4 = 24$ chữ số 0 tận cùng.',
        },
        {
          type: 'table',
          headers: ['Mẹo giảm vòng lặp', 'Công thức', 'Ví dụ'],
          rows: [
            [
              'Đếm số chia hết cho $k$ trong đoạn $[a, b]$',
              '$\\lfloor b/k \\rfloor - \\lfloor (a-1)/k \\rfloor$',
              '$[10, 30]$ và $k = 7$ cho $4 - 1 = 3$ số: 14, 21, 28',
            ],
            ['Tổng $1 + 2 + \\cdots + n$', '$n(n + 1)/2$', '$n = 100$ cho 5050'],
            [
              'Tổng cấp số cộng',
              'Tổng số đầu và số cuối, nhân với số số hạng, chia 2',
              '$3 + 5 + \\cdots + 21 = (3 + 21) \\cdot 10/2 = 120$',
            ],
            [
              'Kiểm tra số chính phương',
              'Gán `r = sqrtl(n)`, chỉnh lại `r` rồi so `r * r == n`',
              '49 có, 50 không',
            ],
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
          text: 'Điều kiện vòng lặp nên viết là `d * d <= n` với biến kiểu `long long`, không viết `d <= sqrt(n)`, để tránh sai số của số thực. Khi đầu vào tới $10^{12}$, vòng lặp chỉ chạy khoảng $10^6$ lần.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Số 1 không phải số nguyên tố, còn số 2 là số nguyên tố. Khi phân tích thừa số, nhớ xét phần còn lại $n > 1$ sau vòng lặp. Khi đếm ước theo cặp, nếu $d^2 = n$ thì chỉ đếm $d$ một lần.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Kiểm tra nguyên tố, phân tích thừa số, số ước, tổng ước, số 0 tận cùng của n!',
      source: `// Input: một số nguyên n (1 <= n <= 10^12)
// Output: nguyên tố hay không, phân tích, số ước, tổng ước, số chữ số 0 tận cùng của n!
#include <bits/stdc++.h>
using namespace std;

int main() {
    long long n;
    cin >> n;

    // Kiểm tra nguyên tố: thử chia đến căn n
    bool prime = (n >= 2);
    for (long long d = 2; d * d <= n; d++)
        if (n % d == 0) { prime = false; break; }
    cout << (prime ? "YES" : "NO") << "\\n";

    // Phân tích thừa số bằng chia thử
    vector<pair<long long, int>> f;
    long long m = n;
    for (long long d = 2; d * d <= m; d++) {
        if (m % d != 0) continue;
        int a = 0;
        while (m % d == 0) { m /= d; a++; }
        f.push_back({d, a});
    }
    if (m > 1) f.push_back({m, 1}); // phần còn lại là một số nguyên tố

    long long cnt = 1, sum = 1;
    for (int i = 0; i < (int)f.size(); i++) {
        long long p = f[i].first;
        int a = f[i].second;
        cout << p << "^" << a << (i + 1 < (int)f.size() ? " * " : "\\n");
        cnt *= (a + 1);
        long long s = 1, pw = 1;      // s = 1 + p + ... + p^a
        for (int j = 0; j < a; j++) { pw *= p; s += pw; }
        sum *= s;
    }
    if (n == 1) cout << "1\\n";
    cout << cnt << " " << sum << "\\n";

    // Công thức Legendre: số mũ của 5 trong n!
    long long zeros = 0;
    for (long long q = n; q > 0; q /= 5) zeros += q / 5;
    cout << zeros << "\\n";
    return 0;
}
`,
      explain:
        'Độ phức tạp $O(\\sqrt{n})$, đủ nhanh với $n \\le 10^{12}$. Tổng các ước có thể lớn hơn $n$, nhưng với $n \\le 10^{12}$ vẫn nằm trong `long long`.',
    },
  ],
};

export default content;
