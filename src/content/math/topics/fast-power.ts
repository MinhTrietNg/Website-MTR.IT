import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'fast-power',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán: tính `a^b mod m` với `b` rất lớn, ví dụ `b = 10^18`. Nhân `a` với chính nó `b` lần thì mất cả đời cũng không xong.',
        },
        {
          type: 'p',
          text: 'Mẹo: **bình phương liên tục**. Biết `a^8` thì `a^16 = a^8 * a^8`, chỉ cần một phép nhân. Ta viết `b` ở hệ nhị phân rồi ghép các lũy thừa `a^1, a^2, a^4, a^8, ...` ứng với các bit 1. Số phép nhân chỉ khoảng `2 * log2(b)`, với `b = 10^18` là chừng 120 phép.',
        },
        {
          type: 'p',
          text: 'Ví dụ `3^13`: vì `13 = 8 + 4 + 1` (nhị phân `1101`) nên `3^13 = 3^8 * 3^4 * 3^1`.',
        },
        {
          type: 'p',
          text: 'Cách nghĩ đệ quy: nếu `b` chẵn thì `a^b = (a^(b/2))^2`; nếu `b` lẻ thì nhân thêm một `a`. Mỗi lần `b` giảm một nửa.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Gán `res = 1 % m`, `a = a % m`.',
            'Trong khi `b > 0`: nếu bit cuối của `b` là 1 (`b & 1`) thì `res = res * a % m`.',
            'Bình phương cơ số: `a = a * a % m`, rồi bỏ bit cuối: `b >>= 1`.',
            'Hết vòng lặp, `res` là đáp án. Độ phức tạp `O(log b)`.',
          ],
        },
        {
          type: 'table',
          headers: ['b (nhị phân)', 'Bit cuối', 'res', 'a sau bước (mod 1000)'],
          rows: [
            ['13 (1101)', '1', '1 * 3 = 3', '9'],
            ['6 (110)', '0', '3', '81'],
            ['3 (11)', '1', '3 * 81 = 243', '6561 % 1000 = 561'],
            ['1 (1)', '1', '243 * 561 % 1000 = 323', '(không cần nữa)'],
          ],
        },
        {
          type: 'p',
          text: 'Kiểm tra: `3^13 = 1594323`, chia 1000 dư **323**. Khớp.',
        },
        {
          type: 'p',
          text: '**Nhân Ấn Độ:** khi `m` tới `10^18`, tích `a * a` vượt `long long`. Ta tính `a * b mod m` bằng cùng ý tưởng nhưng đổi nhân thành cộng: duyệt bit của `b`, mỗi bước cộng dồn và nhân đôi `a`. Phép nhân chậm thêm `O(log b)` nhưng không bao giờ tràn. Nếu trình chấm hỗ trợ, ép sang `__int128` sẽ gọn hơn.',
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
          text: 'Học thuộc bản vòng lặp 6 dòng ở dưới. Bản này không đệ quy nên không lo tràn ngăn xếp và chạy nhanh hơn một chút.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên `a %= m` trước khi bắt đầu, khiến `a * a` tràn ngay bước đầu. Khởi tạo `res = 1` thay vì `1 % m` sẽ sai khi `m = 1` và `b = 0`. Với `m` cỡ `10^18` phải dùng nhân Ấn Độ hoặc `__int128`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Lũy thừa nhanh (đệ quy và vòng lặp) với nhân Ấn Độ',
      source: `// Input: a b m (0 <= a, b <= 1e18; 1 <= m <= 1e18)
// Output: a^b mod m (in hai lần: bản đệ quy và bản vòng lặp)
#include <bits/stdc++.h>
using namespace std;
typedef long long ll;

// Nhân Ấn Độ: tính a * b mod m mà không tràn (m <= 1e18)
ll mulmod(ll a, ll b, ll m) {
    a %= m;
    ll res = 0;
    while (b > 0) {
        if (b & 1) res = (res + a) % m;  // res, a < m <= 1e18 nên tổng < 2e18
        a = (a + a) % m;
        b >>= 1;
    }
    return res;
}

// Bản đệ quy: a^b = (a^(b/2))^2, nhân thêm a nếu b lẻ
ll powRec(ll a, ll b, ll m) {
    if (b == 0) return 1 % m;
    ll half = powRec(a, b / 2, m);
    ll res = mulmod(half, half, m);
    if (b & 1) res = mulmod(res, a, m);
    return res;
}

// Bản vòng lặp theo bit của b
ll powIter(ll a, ll b, ll m) {
    ll res = 1 % m;
    a %= m;
    while (b > 0) {
        if (b & 1) res = mulmod(res, a, m);  // bit này bằng 1 thì nhân vào
        a = mulmod(a, a, m);                 // a, a^2, a^4, a^8, ...
        b >>= 1;
    }
    return res;
}

int main() {
    ll a, b, m;
    cin >> a >> b >> m;
    cout << powRec(a % m, b, m) << '\\n';
    cout << powIter(a, b, m) << '\\n';
    return 0;
}
`,
      explain:
        'Lũy thừa nhanh cần `O(log b)` phép nhân; dùng nhân Ấn Độ thì tổng thành `O(log b * log m)`. Nếu `m <= 2 * 10^9` chỉ cần `res * a % m` với `long long` là đủ, không cần `mulmod`.',
    },
  ],
};

export default content;
