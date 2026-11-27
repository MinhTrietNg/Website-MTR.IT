import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'bitset-optimization',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '`std::bitset<N>` là một dãy `N` bit được đóng gói thành các từ máy 64 bit. Các phép `&`, `|`, `^`, `<<`, `>>`, `count()` xử lý **64 bit trong một lệnh**, nên một phép toán trên cả dãy chỉ tốn khoảng `N / 64` bước thay vì `N`. Thuật toán không đổi, chỉ chia hằng số cho 64.',
        },
        {
          type: 'p',
          text: 'Ví dụ subset sum: bit thứ `s` bằng 1 nghĩa là "tạo được tổng `s`". Ban đầu chỉ có bit 0. Thêm số `x` tức là: mọi tổng cũ `s` sinh thêm tổng `s + x`, chính là `b |= b << x`. Với `a = [2, 3, 7]`: sau 2 → `{0, 2}`; sau 3 → `{0, 2, 3, 5}`; sau 7 → `{0, 2, 3, 5, 7, 9, 10, 12}`, tức **8** tổng.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'table',
          headers: ['Bài toán', 'Cách thường', 'Dùng bitset'],
          rows: [
            ['Subset sum, `n` số, tổng tối đa `S`', '`O(n · S)`', '`b |= b << a[i]`: `O(n · S / 64)`'],
            ['Bao đóng bắc cầu (ai tới được ai)', 'Floyd `O(n³)`', 'Nếu `i` tới được `k` thì `reach[i] |= reach[k]`: `O(n³ / 64)`'],
            ['Đếm tam giác trong đồ thị', 'Thử mọi bộ ba `O(n³)`', 'Với mỗi cạnh `(u, v)`: `(adj[u] & adj[v]).count()`: `O(m · n / 64)`'],
          ],
        },
        {
          type: 'steps',
          items: [
            'Ước lượng độ phức tạp cách thường, ví dụ `n · S = 2000 · 10^5 = 2·10^8` phép.',
            'Kiểm tra vòng trong cùng có phải là một phép AND/OR/XOR/dịch bit trên cả mảng 0/1 hay không.',
            'Nếu có, thay mảng `bool` bằng `bitset<MAXS>`; chi phí còn `2·10^8 / 64 ≈ 3·10^6` từ máy — chạy rất nhanh.',
            'Kích thước bitset phải là **hằng số lúc biên dịch**, nên chọn theo giới hạn lớn nhất của đề.',
          ],
        },
        {
          type: 'p',
          text: 'Quy tắc ước lượng: nếu cách thường cỡ `10^10`, chia 64 còn khoảng `1.6·10^8` phép đơn giản, thường vẫn lọt 1–2 giây. Nếu cách thường cỡ `10^12` thì bitset không cứu được, cần thuật toán khác.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Khi nào nghĩ tới bitset',
          text: 'Trạng thái là mảng 0/1 và phép chuyển là "OR cả một hàng" hoặc "dịch cả mảng". Giới hạn kiểu `n, S <= 10^5` hoặc `n <= 2000` với lời giải `O(n³)` là dấu hiệu rõ. `count()`, `any()`, `_Find_first()`, `_Find_next(i)` cũng chạy theo từng từ 64 bit.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Không khai báo `bitset<N>` cỡ lớn làm biến cục bộ trong hàm (dễ tràn stack) — hãy để toàn cục. Mảng `bitset<2000> reach[2000]` chỉ tốn 0.5 MB nhưng `bitset<100000>` nhân với `10^5` hàng thì quá bộ nhớ. Truy cập từng bit bằng `b[i]` trong vòng lặp thì **không** được tăng tốc.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đếm các tổng tạo được bằng bitset',
      source: `// Input: n, tiếp theo n số nguyên dương a[i]; tổng mọi a[i] <= 100000
// Output: số giá trị tổng khác nhau tạo được (kể cả tổng 0 của tập rỗng)
//         và có tạo được tổng S hay không (dòng cuối input là S)
#include <bits/stdc++.h>
using namespace std;

const int MAXS = 100001;
bitset<MAXS> can; // can[s] = 1 nếu tạo được tổng s

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    can[0] = 1;
    for (int i = 0; i < n; i++) {
        int x;
        cin >> x;
        can |= can << x; // mọi tổng cũ s sinh thêm tổng s + x
    }
    int S;
    cin >> S;
    cout << can.count() << '\\n';
    cout << (S >= 0 && S < MAXS && can[S] ? "YES" : "NO") << '\\n';
    return 0;
}
`,
      explain: 'Mỗi số tốn `O(MAXS / 64)` nên tổng là `O(n · S / 64)`, bộ nhớ chỉ `MAXS / 8` byte. Kích thước bitset phải là hằng số và nên đặt toàn cục.',
    },
  ],
};

export default content;
