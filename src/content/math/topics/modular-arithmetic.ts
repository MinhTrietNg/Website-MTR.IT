import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'modular-arithmetic',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Nhiều bài có đáp án rất lớn, ví dụ số cách xếp hàng của 100 bạn. Số đó dài hơn 150 chữ số, không kiểu số nào chứa nổi. Vì vậy đề bài thường yêu cầu: **in ra phần dư khi chia cho m** (hay gặp nhất là `m = 10^9 + 7`).',
        },
        {
          type: 'p',
          text: 'Ý tưởng chính: ta **không cần tính hết rồi mới chia**. Sau mỗi phép cộng, trừ, nhân, ta lấy dư ngay. Các số luôn nhỏ hơn `m`, nên không bị tràn. Giống đồng hồ 12 giờ: 10 giờ cộng thêm 5 tiếng là 3 giờ, ta chỉ quan tâm phần dư cho 12.',
        },
        {
          type: 'p',
          text: 'Ví dụ với `m = 7`: `10 + 12 = 22`, mà `22 % 7 = 1`. Lấy dư trước: `10 % 7 = 3`, `12 % 7 = 5`, rồi `(3 + 5) % 7 = 1`. Hai cách cho cùng kết quả.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'table',
          headers: ['Phép tính', 'Cách viết an toàn', 'Ví dụ a = 10, b = 12, m = 7'],
          rows: [
            ['Cộng', '`(a % m + b % m) % m`', '`(3 + 5) % 7 = 1`, đúng vì `22 % 7 = 1`'],
            ['Trừ', '`((a % m - b % m) % m + m) % m`', '`(3 - 5 + 7) % 7 = 5`, vì `-2` ứng với dư `5`'],
            ['Nhân', '`(a % m) * (b % m) % m`', '`3 * 5 % 7 = 1`, đúng vì `120 % 7 = 1`'],
            ['Chia', '**Không** làm như trên được', '`12 / 4 = 3` nhưng `(12 % 7) / (4 % 7) = 5 / 4 = 1`'],
          ],
        },
        {
          type: 'steps',
          items: [
            '**Số âm:** trong C++, `-2 % 7` cho ra `-2`, không phải `5`. Vì thế sau phép trừ phải cộng thêm `m` rồi lấy dư lần nữa.',
            '**Tránh tràn khi nhân:** nếu `a, b < 10^9 + 7` thì tích nhỏ hơn khoảng `10^18`, vừa với `long long`. Nếu `m` lớn tới `10^18` thì tích vượt `long long`; khi đó ép sang `__int128` rồi mới nhân.',
            '**Số rất dài cho dạng xâu:** đọc từng chữ số từ trái sang phải, cập nhật `r = (r * 10 + chữ_số) % m`. Ví dụ `12345 % 7`: r lần lượt là 1, 5, 4, 2, 4. Kết quả là 4.',
            'Phép chia cần dùng **nghịch đảo modulo**, sẽ học ở bài sau.',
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
          title: 'Thói quen tốt',
          text: 'Khai báo `const long long MOD = 1e9 + 7;` và lấy dư **sau mỗi phép tính**, kể cả trong vòng lặp. Viết sẵn hàm `add`, `sub`, `mul` để khỏi quên.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Nhân hai biến `int` sẽ tràn trước khi kịp lấy dư: `a * b % MOD` với `a, b` kiểu `int` là sai. Hãy dùng `1LL * a * b % MOD`. Đừng quên xử lý kết quả âm sau phép trừ.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Cộng, trừ, nhân dưới modulo và lấy dư số lớn',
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
        'Mỗi phép tính chạy `O(1)`, lấy dư xâu dài L chữ số mất `O(L)`. Chú ý `prod` khởi tạo `1 % m` để đúng cả khi `m = 1`; với `m` tới `10^18` thì cả `r * 10` lẫn tích hai số đều phải ép sang `__int128`.',
    },
  ],
};

export default content;
