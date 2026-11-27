import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'gcd-lcm',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**ƯCLN** (ước chung lớn nhất) của $a$ và $b$ là số lớn nhất mà cả $a$ và $b$ đều chia hết cho nó, ký hiệu $\\gcd(a, b)$.',
        },
        {
          type: 'p',
          text: '**BCNN** (bội chung nhỏ nhất) của $a$ và $b$ là số dương nhỏ nhất chia hết cho cả $a$ và $b$. Tích của ƯCLN và BCNN đúng bằng tích $a b$. Vì vậy, gọi $L$ là BCNN của $a$ và $b$ thì:',
        },
        {
          type: 'math',
          tex: 'L = \\frac{a b}{\\gcd(a, b)}',
          caption: 'Liên hệ giữa ƯCLN và BCNN',
        },
        {
          type: 'p',
          text: 'Gọi số dư khi chia $a$ cho $b$ là $a \\bmod b$. Thuật toán Euclid tìm ƯCLN dựa trên đẳng thức:',
        },
        {
          type: 'math',
          tex: '\\gcd(a, b) = \\gcd(b,\\ a \\bmod b)',
          caption: 'Bước lặp của thuật toán Euclid',
        },
        {
          type: 'p',
          text: 'Lý do: $a \\bmod b = a - k b$, với $k$ là thương của phép chia $a$ cho $b$. Vì vậy mọi số chia hết cả $a$ và $b$ cũng chia hết $a \\bmod b$, và ngược lại. Hai cặp số có cùng tập ước chung nên có cùng ƯCLN. Khi $b = 0$ thì đáp án là $a$.',
        },
        {
          type: 'p',
          text: 'Ví dụ: $\\gcd(48, 18) = \\gcd(18, 12) = \\gcd(12, 6) = \\gcd(6, 0) = 6$. Từ đó BCNN của 48 và 18 là $48 \\cdot 18/6 = 144$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Thuật toán Euclid thay cặp $(a, b)$ bằng $(b,\\ a \\bmod b)$ cho đến khi $b = 0$, rồi trả về $a$.',
            'C++17 có sẵn hàm `gcd(a, b)` trong thư viện `<numeric>`, còn GCC có hàm `__gcd(a, b)`.',
            'Tính BCNN bằng `a / gcd(a, b) * b`. Chia trước rồi mới nhân để giảm nguy cơ tràn số.',
            'Tính ƯCLN của cả dãy: gán `g = 0`, rồi gán `g = gcd(g, a[i])` với từng phần tử. Cách này đúng vì $\\gcd(0, x) = x$. ƯCLN trên đoạn $[l, r]$ làm tương tự, chỉ duyệt $i$ từ $l$ đến $r$.',
          ],
        },
        {
          type: 'p',
          text: 'Sau mỗi hai bước của Euclid, $a$ giảm ít nhất một nửa, nên số bước là $O(\\log \\min(a, b))$ với $\\log$ cơ số 2. Khi $a, b \\le 10^{18}$ thì $\\log \\min(a, b) < 60$, nên vòng lặp chạy chưa tới 120 lần.',
        },
        {
          type: 'p',
          text: 'Bài hay gặp là đếm các số trong đoạn $[a, b]$ chia hết cho $x$ hoặc $y$. Gọi $X$ là tập các số trong đoạn chia hết cho $x$ và $Y$ là tập các số chia hết cho $y$.',
        },
        {
          type: 'p',
          text: 'Số phần tử của tập $X$ ký hiệu là $\\lvert X \\rvert$. Phần nguyên của $t$, tức $t$ làm tròn xuống, ký hiệu là $\\lfloor t \\rfloor$. Số phần tử của $X$ tính bằng:',
        },
        {
          type: 'math',
          tex: '\\lvert X \\rvert = \\left\\lfloor \\frac{b}{x} \\right\\rfloor - \\left\\lfloor \\frac{a-1}{x} \\right\\rfloor',
          caption: 'Số bội của x trong đoạn [a, b]',
        },
        {
          type: 'p',
          text: 'Số chia hết cho cả $x$ và $y$ là bội của BCNN của $x$ và $y$. Chúng nằm trong phần chung $X \\cap Y$ nên bị đếm hai lần, phải trừ đi một lần. Bảng dưới ghi công thức cho hai và ba tập, với $Z$ là tập các số chia hết cho $z$.',
        },
        {
          type: 'table',
          headers: ['Bài toán', 'Công thức bao hàm loại trừ'],
          rows: [
            [
              'Chia hết cho $x$ hoặc $y$',
              '$\\lvert X \\rvert + \\lvert Y \\rvert - \\lvert X \\cap Y \\rvert$, với $X \\cap Y$ là các bội của BCNN của $x$ và $y$',
            ],
            [
              'Chia hết cho $x$, $y$ hoặc $z$',
              'Cộng $\\lvert X \\rvert + \\lvert Y \\rvert + \\lvert Z \\rvert$, trừ $\\lvert X \\cap Y \\rvert + \\lvert X \\cap Z \\rvert + \\lvert Y \\cap Z \\rvert$, cộng $\\lvert X \\cap Y \\cap Z \\rvert$',
            ],
            [
              'Ví dụ $[1, 20]$, $x = 4$, $y = 6$',
              '$5 + 3 - 1 = 7$ số: 4, 6, 8, 12, 16, 18, 20',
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
          text: 'Dùng hàm `gcd` có sẵn để đỡ phải tự viết. Khi tính BCNN của nhiều số để đếm trong đoạn $[a, b]$, có thể dừng sớm. Nếu BCNN đã vượt quá $b$ thì không còn số nào trong đoạn chia hết cho nó.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Viết `a * b / gcd(a, b)` dễ tràn `long long` dù kết quả nhỏ. Khi trừ phần giao, phải dùng BCNN chứ không dùng tích $x y$. Ví dụ 4 và 6 có phần giao là các bội của 12, không phải của 24.',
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
      explain:
        'Mỗi lần gọi `euclid` tốn $O(\\log \\min(a, b))$. Chương trình giả sử BCNN của dãy vẫn nằm trong `long long`. Với dãy dài và các số lớn, BCNN có thể tràn chỉ sau vài phần tử.',
    },
  ],
};

export default content;
