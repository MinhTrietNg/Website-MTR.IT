import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'arrays',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: 'Mảng là **một dãy ô nhớ liền nhau, cùng kiểu**, đánh số thứ tự. Hãy hình dung dãy tủ đựng đồ ở siêu thị: mỗi tủ có một số hiệu, muốn lấy đồ ở tủ số 3 thì đi thẳng tới tủ 3, không cần mở tủ 1 và 2.',
        },
        {
          type: 'p',
          text: 'Khai báo `int a[100];` tạo 100 ô từ `a[0]` đến `a[99]`. Trong C++ chỉ số **bắt đầu từ 0**. Nhiều bạn thi HSG thích dùng chỉ số từ 1 (`a[1]..a[n]`) cho khớp với đề; khi đó khai báo dư ra vài ô, ví dụ `a[n + 5]`.',
        },
        {
          type: 'list',
          items: [
            '**Mảng toàn cục** (khai báo ngoài `main`): tự được gán 0, được khai báo rất lớn (cỡ 10^7 số `int`).',
            '**Mảng cục bộ** (trong `main`): chứa giá trị rác nếu không gán, và mảng quá lớn dễ làm chương trình bị lỗi tràn bộ nhớ ngăn xếp.',
          ],
        },
      ],
    },
    {
      heading: 'Cú pháp và ví dụ',
      blocks: [
        {
          type: 'table',
          headers: ['Thao tác', 'Cách làm', 'Ví dụ với a = 1 2 3 4 5'],
          rows: [
            ['Duyệt', '`for (int i = 1; i <= n; i++) cout << a[i];`', 'In 1 2 3 4 5'],
            ['Đảo mảng', 'Đổi chỗ `a[i]` với `a[n + 1 - i]` khi `i < n + 1 - i`', '5 4 3 2 1'],
            ['Kiểm tra đối xứng', 'Mọi `i` đều có `a[i] == a[n + 1 - i]`', '1 2 3 2 1 là đối xứng'],
            ['Dịch vòng trái k', 'Phần tử mới ở vị trí `i` là `a[(i - 1 + k) % n + 1]`', 'k = 2: 3 4 5 1 2'],
            ['Chèn x vào vị trí p', 'Dời `a[n]..a[p]` sang phải 1 ô (duyệt từ cuối), gán `a[p] = x`, `n++`', 'Chèn 9 vào p = 2: 1 9 2 3 4 5'],
            ['Xóa vị trí p', 'Dời `a[p + 1]..a[n]` sang trái 1 ô, `n--`', 'Xóa p = 2: 1 3 4 5'],
          ],
        },
        {
          type: 'p',
          text: '**Mảng đánh dấu (đếm tần suất):** khi các giá trị nhỏ (ví dụ đến 10^6), dùng `cnt[v]` là số lần giá trị `v` xuất hiện. Đọc `x` thì `cnt[x]++`. Ví dụ dãy 2 5 2 7 2 cho `cnt[2] = 3`, `cnt[5] = 1`, `cnt[7] = 1`.',
        },
      ],
    },
    {
      heading: 'Lỗi hay gặp',
      blocks: [
        {
          type: 'callout',
          tone: 'warn',
          title: 'Truy cập ngoài mảng',
          text: 'Mảng `int a[5]` chỉ có `a[0]..a[4]`. Đọc `a[5]` hay `a[-1]` thì C++ **không báo lỗi** mà âm thầm đọc ô nhớ khác, cho kết quả sai ngẫu nhiên hoặc chương trình bị dừng (Runtime Error). Khi chèn phần tử, phải dời từ cuối về đầu, nếu không sẽ ghi đè mất dữ liệu.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo',
          text: 'Khai báo mảng toàn cục với kích thước theo giới hạn đề cộng thêm vài ô, ví dụ `const int N = 100005; int a[N];`. Như vậy vừa có sẵn giá trị 0, vừa không sợ thiếu ô khi dùng chỉ số từ 1.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đảo mảng, kiểm tra đối xứng, dịch vòng và đếm tần suất',
      source: `// Input: n (1 <= n <= 1e5); n số nguyên 0 <= a_i <= 1e6; số k (0 <= k <= 1e9)
// Output: mảng đảo; YES/NO đối xứng; mảng dịch vòng trái k; giá trị xuất hiện nhiều nhất
#include <bits/stdc++.h>
using namespace std;

const int N = 100005, MAXV = 1000005;
int a[N], b[N], cnt[MAXV];     // mảng toàn cục: tự bằng 0

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long k;
    cin >> n;
    for (int i = 1; i <= n; i++) cin >> a[i];
    cin >> k;

    // 1) In mảng đảo ngược (không làm thay đổi a)
    for (int i = n; i >= 1; i--) cout << a[i] << " \\n"[i == 1];

    // 2) Kiểm tra đối xứng: so a[i] với phần tử đối diện a[n + 1 - i]
    bool sym = true;
    for (int i = 1; i <= n / 2; i++)
        if (a[i] != a[n + 1 - i]) { sym = false; break; }
    cout << (sym ? "YES" : "NO") << "\\n";

    // 3) Dịch vòng trái k bước: k lớn thì chỉ cần k % n
    int s = k % n;
    for (int i = 1; i <= n; i++) b[i] = a[(i - 1 + s) % n + 1];
    for (int i = 1; i <= n; i++) cout << b[i] << " \\n"[i == n];

    // 4) Đếm tần suất bằng mảng đánh dấu
    for (int i = 1; i <= n; i++) cnt[a[i]]++;
    int best = 0;
    for (int v = 0; v < MAXV; v++)
        if (cnt[v] > cnt[best]) best = v; // bằng nhau thì giữ giá trị nhỏ hơn
    cout << best << " " << cnt[best] << "\\n";
    return 0;
}
`,
      explain:
        'Các thao tác đảo, kiểm tra đối xứng, dịch vòng đều `O(n)`; đếm tần suất tốn `O(n + MAXV)` thời gian và bộ nhớ. Chú ý lấy `k % n` trước khi dịch và chỉ dùng mảng đánh dấu khi giá trị đủ nhỏ.',
    },
  ],
};

export default content;
