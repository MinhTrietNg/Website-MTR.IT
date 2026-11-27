import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'gcd-lcm',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**ƯCLN** (ước chung lớn nhất) của `a` và `b` là số lớn nhất chia hết cả hai. **BCNN** (bội chung nhỏ nhất) là số dương nhỏ nhất chia hết cho cả hai. Hai số liên hệ bằng công thức `ƯCLN(a, b) · BCNN(a, b) = a · b`.',
        },
        {
          type: 'p',
          text: 'Thuật toán Euclid dựa trên một nhận xét: `ƯCLN(a, b) = ƯCLN(b, a % b)`. Lý do ngắn gọn: `a % b = a - k·b`, nên mọi số chia hết cả `a` và `b` cũng chia hết `a % b`, và ngược lại. Hai cặp có cùng tập ước chung, nên cùng ƯCLN. Khi `b = 0` thì đáp án là `a`.',
        },
        {
          type: 'p',
          text: 'Ví dụ: `ƯCLN(48, 18) = ƯCLN(18, 12) = ƯCLN(12, 6) = ƯCLN(6, 0) = 6`. Khi đó `BCNN(48, 18) = 48 / 6 · 18 = 144`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Euclid: lặp `(a, b) = (b, a % b)` đến khi `b = 0`, trả về `a`. Mỗi 2 bước số giảm ít nhất một nửa, nên chạy `O(log)` bước.',
            'Trong C++17 có sẵn `gcd(a, b)` (thư viện `<numeric>`) và `__gcd(a, b)` của GCC.',
            'BCNN: tính `a / gcd(a, b) * b`, **chia trước rồi mới nhân** để giảm nguy cơ tràn số.',
            'ƯCLN của cả dãy: `g = 0`, rồi `g = gcd(g, a[i])` với từng phần tử (vì `gcd(0, x) = x`). ƯCLN trên một đoạn `[l, r]` làm tương tự, chỉ duyệt từ `l` đến `r`.',
            'Đếm số trong `[a, b]` chia hết cho `x` **hoặc** `y`: `đếm(x) + đếm(y) - đếm(BCNN(x, y))`, với `đếm(k) = b/k - (a-1)/k`.',
          ],
        },
        {
          type: 'table',
          headers: ['Bài toán', 'Công thức bao hàm loại trừ'],
          rows: [
            ['Chia hết cho `x` hoặc `y`', '`|X| + |Y| - |X∩Y|`, với `X∩Y` là bội của `BCNN(x, y)`'],
            ['Chia hết cho `x`, `y` hoặc `z`', '`|X|+|Y|+|Z| - |X∩Y| - |X∩Z| - |Y∩Z| + |X∩Y∩Z|`'],
            ['Ví dụ `[1, 20]`, `x = 4`, `y = 6`', '`5 + 3 - 1 = 7` (4, 6, 8, 12, 16, 18, 20)'],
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
          text: 'Dùng `gcd` có sẵn cho nhanh. Khi tính BCNN của nhiều số, nếu BCNN đã vượt quá `b` thì không còn số nào trong `[a, b]` chia hết cho nó, có thể dừng sớm.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Viết `a * b / gcd(a, b)` dễ tràn `long long` dù kết quả nhỏ. Khi trừ phần giao, phải dùng **BCNN** chứ không phải `x * y` (ví dụ 4 và 6 có giao là bội của 12, không phải 24).',
        },
      ],
    },
  ],
  code: [
    {
      title: 'ƯCLN, BCNN và đếm số chia hết cho x hoặc y',
      source: `// Input: dòng 1 là n và dãy n số; dòng 2 là a b x y
// Output: ƯCLN và BCNN của dãy; số lượng số trong [a, b] chia hết cho x hoặc y
#include <bits/stdc++.h>
using namespace std;

long long euclid(long long a, long long b) {
    while (b != 0) {
        long long r = a % b; // gcd(a, b) = gcd(b, a % b)
        a = b;
        b = r;
    }
    return a;
}

long long lcmOf(long long a, long long b) {
    return a / euclid(a, b) * b; // chia trước, nhân sau
}

// Số bội của k trong đoạn [a, b]
long long countMul(long long a, long long b, long long k) {
    return b / k - (a - 1) / k;
}

int main() {
    int n;
    cin >> n;
    long long g = 0, l = 1;
    for (int i = 0; i < n; i++) {
        long long v;
        cin >> v;
        g = euclid(g, v);   // gcd(0, v) = v
        l = lcmOf(l, v);
    }
    cout << g << " " << l << "\\n";

    long long a, b, x, y;
    cin >> a >> b >> x >> y;
    long long ans = countMul(a, b, x) + countMul(a, b, y)
                  - countMul(a, b, lcmOf(x, y)); // bao hàm loại trừ
    cout << ans << "\\n";
    return 0;
}
`,
      explain: 'Mỗi lần gọi Euclid tốn `O(log(min(a, b)))`. Chương trình giả sử BCNN của dãy vẫn nằm trong `long long`; với dãy dài và số lớn, BCNN có thể tràn rất nhanh.',
    },
  ],
};

export default content;
