import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'fast-power',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán: tính số dư khi chia $a^b$ cho $m$, ký hiệu $a^b \\bmod m$, với $b$ lớn tới $10^{18}$. Nhân $a$ với chính nó $b$ lần thì cần $10^{18}$ phép nhân. Theo mốc $10^8$ phép tính mỗi giây, việc đó mất hơn 300 năm.',
        },
        {
          type: 'p',
          text: 'Cách làm là **bình phương liên tục**. Biết $a^8$ thì $a^{16} = a^8 \\cdot a^8$, chỉ tốn một phép nhân. Ta viết $b$ ở hệ nhị phân rồi nhân các lũy thừa $a^1, a^2, a^4, a^8, \\dots$ ứng với các bit 1 của $b$.',
        },
        {
          type: 'p',
          text: 'Số phép nhân chỉ khoảng $2 \\log_2 b$. Ở đây $\\log_2 b$ gần bằng số chữ số của $b$ khi viết ở hệ nhị phân, khoảng 60 với $b = 10^{18}$, nên chỉ cần chừng 120 phép nhân.',
        },
        {
          type: 'p',
          text: 'Ví dụ với $3^{13}$: vì $13 = 8 + 4 + 1$, viết ở hệ nhị phân là $1101_2$, nên $3^{13} = 3^8 \\cdot 3^4 \\cdot 3^1$.',
        },
        {
          type: 'p',
          text: 'Cũng có thể nghĩ theo đệ quy. Nếu $b$ chẵn thì $a^b = (a^{b/2})^2$; nếu $b$ lẻ thì nhân thêm một thừa số $a$. Mỗi lần gọi, $b$ giảm một nửa.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Gán `res = 1 % m` và `a = a % m`.',
            'Trong khi `b > 0`: nếu bit cuối của $b$ bằng 1, tức `b & 1` khác 0, thì `res = res * a % m`.',
            'Bình phương cơ số bằng `a = a * a % m`, rồi bỏ bit cuối của $b$ bằng `b >>= 1`.',
            'Hết vòng lặp, `res` là đáp án. Độ phức tạp là $O(\\log b)$.',
          ],
        },
        {
          type: 'p',
          text: 'Bảng dưới chạy tay với $a = 3$, $b = 13$, $m = 1000$. Mỗi hàng là một lượt của vòng lặp.',
        },
        {
          type: 'table',
          headers: ['`b` (nhị phân)', 'Bit cuối', '`res`', '`a` sau bước'],
          rows: [
            ['13 ($1101_2$)', '1', '$1 \\cdot 3 = 3$', '9'],
            ['6 ($110_2$)', '0', '3', '81'],
            ['3 ($11_2$)', '1', '$3 \\cdot 81 = 243$', '$6561 \\bmod 1000 = 561$'],
            ['1 ($1_2$)', '1', '$(243 \\cdot 561) \\bmod 1000 = 323$', 'Không cần nữa'],
          ],
        },
        {
          type: 'p',
          text: 'Kiểm tra: $3^{13} = 1\\,594\\,323$, chia 1000 dư 323, khớp với bảng.',
        },
        {
          type: 'p',
          text: 'Khi $m$ tới $10^{18}$, tích `a * a` vượt `long long`. Lúc đó ta tính $(x \\cdot y) \\bmod m$ bằng **nhân Ấn Độ**, tức cùng ý tưởng trên nhưng đổi nhân thành cộng. Duyệt các bit của $y$; gặp bit 1 thì cộng $x$ vào kết quả, sau mỗi bước nhân đôi $x$, mọi phép đều lấy dư cho $m$.',
        },
        {
          type: 'p',
          text: 'Mỗi phép nhân như vậy tốn $O(\\log m)$ phép cộng, vì $y < m$, nhưng không bao giờ tràn. Nếu trình chấm hỗ trợ `__int128`, ép sang kiểu này sẽ gọn hơn.',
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
          text: 'Học thuộc bản vòng lặp 6 dòng trong code mẫu. Bản này không đệ quy nên không lo tràn ngăn xếp và chạy nhanh hơn một chút.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên `a %= m` trước vòng lặp khiến `a * a` tràn ngay bước đầu. Khởi tạo `res = 1` thay cho `1 % m` sẽ sai khi $m = 1$ và $b = 0$. Với $m$ cỡ $10^{18}$ phải dùng nhân Ấn Độ hoặc `__int128`.',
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
        'Lũy thừa nhanh cần $O(\\log b)$ phép nhân. Nếu mỗi phép nhân dùng nhân Ấn Độ thì tổng thời gian là $O(\\log b \\cdot \\log m)$. Khi $m \\le 2 \\cdot 10^9$, chỉ cần `res * a % m` với `long long` là đủ, không cần `mulmod`.',
    },
  ],
};

export default content;
