import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'modular-arithmetic',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Nhiều bài có đáp án quá lớn. Ví dụ, số cách xếp 100 học sinh thành một hàng có hơn 150 chữ số, không kiểu số nguyên nào của C++ chứa nổi. Vì vậy đề thường yêu cầu in ra số dư khi chia đáp án cho $m$, hay gặp nhất là $m = 10^9 + 7$.',
        },
        {
          type: 'p',
          text: 'Ta không cần tính hết rồi mới chia. Sau mỗi phép cộng, trừ, nhân, ta lấy dư ngay, nên các số luôn nhỏ hơn $m$ và không bị tràn. Đồng hồ 12 giờ cũng tính như vậy: 10 giờ cộng thêm 5 tiếng là 3 giờ, vì chỉ giữ số dư khi chia cho 12.',
        },
        {
          type: 'p',
          text: 'Số dư khi chia $x$ cho $m$ ký hiệu là $x \\bmod m$. Với $x \\ge 0$, trong C++ nó được viết là `x % m`.',
        },
        {
          type: 'p',
          text: 'Ví dụ với $m = 7$, ta có $10 + 12 = 22$ và $22 \\bmod 7 = 1$. Lấy dư trước: $10 \\bmod 7 = 3$, $12 \\bmod 7 = 5$, rồi $(3 + 5) \\bmod 7 = 1$. Hai cách cho cùng kết quả.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'p',
          text: 'Bảng dưới viết cách lấy dư an toàn cho từng phép tính. Cột ví dụ dùng $a = 10$, $b = 12$, $m = 7$.',
        },
        {
          type: 'table',
          headers: ['Phép tính', 'Cách viết an toàn', 'Ví dụ'],
          rows: [
            ['Cộng', '`(a % m + b % m) % m`', '$(3 + 5) \\bmod 7 = 1$, đúng vì $22 \\bmod 7 = 1$'],
            ['Trừ', '`((a % m - b % m) % m + m) % m`', '$(3 - 5 + 7) \\bmod 7 = 5$, vì $-2 = 7 \\cdot (-1) + 5$'],
            ['Nhân', '`(a % m) * (b % m) % m`', '$(3 \\cdot 5) \\bmod 7 = 1$, đúng vì $120 \\bmod 7 = 1$'],
            ['Chia', 'Không làm như trên được', '$12 / 4 = 3$, nhưng trong C++ `(12 % 7) / (4 % 7)` là `5 / 4 = 1`'],
          ],
        },
        {
          type: 'list',
          items: [
            '**Số âm**: trong C++, `-2 % 7` cho ra `-2` chứ không phải `5`. Vì vậy sau phép trừ phải cộng thêm $m$ rồi lấy dư lần nữa.',
            '**Tránh tràn khi nhân**: nếu $a, b < 10^9 + 7$ thì tích chỉ cỡ $10^{18}$, vừa kiểu `long long`. Nếu $m$ lớn tới $10^{18}$ thì tích vượt `long long`, khi đó ép sang `__int128` rồi mới nhân.',
            '**Số dài cho dạng xâu**: đọc từng chữ số từ trái sang phải. Gọi $r$ là số dư của phần đã đọc; gặp chữ số $d$ thì $r$ thành $(10r + d) \\bmod m$. Ví dụ với $12\\,345 \\bmod 7$, $r$ lần lượt là 1, 5, 4, 2, 4, nên kết quả là 4.',
          ],
        },
        {
          type: 'p',
          text: 'Phép chia không làm như vậy được mà cần dùng nghịch đảo modulo, sẽ học ở bài sau.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Thói quen tốt',
          text: 'Khai báo `const long long MOD = 1e9 + 7;` và lấy dư sau mỗi phép tính, kể cả trong vòng lặp. Viết sẵn các hàm `add`, `sub`, `mul` để khỏi quên.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Tích hai biến kiểu `int` bị tràn trước khi kịp lấy dư, nên viết `a * b % MOD` với hai biến `int` là sai. Dùng `1LL * a * b % MOD`. Nhớ xử lý kết quả âm sau phép trừ.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Cộng, trừ, nhân theo modulo và lấy dư số lớn',
      source: `// Input: dòng 1: xâu số lớn S và m (1 <= m <= 1e18); dòng 2: n; dòng 3: n số a[i] >= 0
// Output: S mod m, tổng mod m, tích mod m, (a[1] - a[2]) mod m
#include <bits/stdc++.h>
using namespace std;

long long m;

long long add(long long a, long long b) { return (a % m + b % m) % m; }
long long sub(long long a, long long b) {
    return ((a % m - b % m) % m + m) % m;  // cộng m để không bị âm
}
long long mul(long long a, long long b) {
    return (__int128)(a % m) * (b % m) % m;  // __int128 để m tới 1e18 vẫn an toàn
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string s;
    int n;
    cin >> s >> m >> n;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;

    // Lấy dư số lớn theo từng chữ số
    long long r = 0;
    for (char c : s) r = ((__int128)r * 10 + (c - '0')) % m;

    long long sum = 0, prod = 1 % m;
    for (long long x : a) {
        sum = add(sum, x);
        prod = mul(prod, x);
    }

    cout << r << '\\n' << sum << '\\n' << prod << '\\n';
    if (n >= 2) cout << sub(a[0], a[1]) << '\\n';
    return 0;
}
`,
      explain:
        'Mỗi phép tính chạy trong $O(1)$, lấy dư một xâu dài $L$ chữ số mất $O(L)$. Biến `prod` khởi tạo bằng `1 % m` để đúng cả khi $m = 1$. Với $m$ tới $10^{18}$, cả `r * 10` lẫn tích hai số đều phải ép sang `__int128`.',
    },
  ],
};

export default content;
