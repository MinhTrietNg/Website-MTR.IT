import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'divisors-primes',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Số `d` là **ước** của `n` nếu `n % d == 0`. Ước luôn đi theo **cặp**: nếu `d` là ước thì `n / d` cũng là ước. Ví dụ `n = 36` có các cặp (1, 36), (2, 18), (3, 12), (4, 9), (6, 6). Trong mỗi cặp, số nhỏ hơn không vượt quá `√n = 6`. Vì vậy chỉ cần thử `d` từ 1 đến `√n`.',
        },
        {
          type: 'p',
          text: 'Số **nguyên tố** là số lớn hơn 1 chỉ có hai ước là 1 và chính nó. Để kiểm tra, thử chia `n` cho mọi `d` từ 2 đến `√n`: không chia hết lần nào thì `n` là số nguyên tố. Chia thử như vậy cũng giúp **phân tích ra thừa số nguyên tố**: `12 = 2^2 · 3`.',
        },
        {
          type: 'p',
          text: 'Biết `n = p1^a1 · p2^a2 · ...` thì: số ước bằng `(a1+1)(a2+1)...`; tổng ước bằng tích các `(1 + p + p^2 + ... + p^a)`. Với `12`: số ước `= 3 · 2 = 6`, tổng ước `= (1+2+4)(1+3) = 28`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Phân tích: cho `d` chạy từ 2 khi `d * d <= n`. Nếu `n % d == 0` thì chia `n` cho `d` liên tục, đếm số lần chia được là số mũ `a`.',
            'Hết vòng lặp, nếu `n > 1` thì phần còn lại là **một số nguyên tố** với số mũ 1.',
            '**Công thức Legendre**: số mũ của `p` trong `n!` là `n/p + n/p^2 + n/p^3 + ...` (chia lấy phần nguyên). Số chữ số 0 tận cùng của `n!` là số mũ của 5, vì số thừa số 2 luôn nhiều hơn.',
            'Ví dụ `100!`: `100/5 + 100/25 = 20 + 4 = 24` chữ số 0 tận cùng.',
          ],
        },
        {
          type: 'table',
          headers: ['Mẹo giảm vòng lặp', 'Công thức', 'Ví dụ'],
          rows: [
            ['Đếm số chia hết cho `k` trong `[a, b]`', '`b/k - (a-1)/k`', '`[10, 30]`, `k = 7`: `4 - 1 = 3` (14, 21, 28)'],
            ['Tổng `1 + 2 + ... + n`', '`n(n+1)/2`', '`n = 100`: 5050'],
            ['Tổng cấp số cộng', '(số đầu + số cuối) · số số hạng / 2', '`3+5+...+21`: `(3+21)·10/2 = 120`'],
            ['Kiểm tra số chính phương', '`r = sqrtl(n)`, chỉnh `r` rồi so `r*r == n`', '`49` có, `50` không'],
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
          text: 'Viết điều kiện `d * d <= n` (dùng `long long`) thay cho `d <= sqrt(n)` để tránh sai số số thực. Với `n` tới `10^12`, vòng lặp chỉ chạy khoảng `10^6` lần.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Số 1 **không** phải số nguyên tố, số 2 thì có. Khi phân tích thừa số, đừng quên phần dư `n > 1` sau vòng lặp. Khi đếm ước bằng cặp, nếu `d * d == n` thì chỉ đếm `d` một lần.',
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
      explain: 'Độ phức tạp `O(√n)`, chạy tốt với `n <= 10^12`. Tổng ước có thể rất lớn; với `n <= 10^12` nó vẫn nằm trong `long long`.',
    },
  ],
};

export default content;
