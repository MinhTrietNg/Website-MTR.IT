import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'arrays',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: '**Mảng** là một dãy ô nhớ liền nhau, cùng kiểu, được đánh số thứ tự. Nhờ số thứ tự, chương trình đọc ngay được một ô bất kỳ mà không phải đi qua các ô đứng trước. Ví dụ đọc `a[3]` là lấy ngay ô số 3, không cần đọc `a[0]`, `a[1]`, `a[2]`.',
        },
        {
          type: 'p',
          text: 'Khai báo `int a[100];` tạo 100 ô từ `a[0]` đến `a[99]`. Trong C++, chỉ số bắt đầu từ 0. Khi thi, nhiều học sinh dùng chỉ số từ 1, tức các ô từ `a[1]` đến `a[n]`, cho khớp với cách đánh số trong đề. Khi đó phải khai báo dư vài ô.',
        },
        {
          type: 'p',
          text: 'Kích thước mảng phải là hằng số biết trước, nên ta khai báo theo giới hạn của đề, ví dụ `const int N = 100005; int a[N];`. Đừng viết `a[n + 5]` với `n` đọc từ bàn phím, vì C++ chuẩn không cho phép.',
        },
        {
          type: 'list',
          items: [
            '**Mảng toàn cục** (khai báo ngoài `main`): mọi ô tự bằng 0, và có thể khai báo tới cỡ $10^7$ số `int`.',
            '**Mảng cục bộ** (khai báo trong `main`): chứa giá trị rác nếu không gán; mảng quá lớn dễ làm chương trình lỗi vì tràn bộ nhớ ngăn xếp.',
          ],
        },
      ],
    },
    {
      heading: 'Cú pháp và ví dụ',
      blocks: [
        {
          type: 'p',
          text: 'Bảng dưới dùng chỉ số từ 1 đến `n`. Cột ví dụ làm trên mảng `a` gồm 1 2 3 4 5.',
        },
        {
          type: 'table',
          headers: ['Thao tác', 'Cách làm', 'Ví dụ'],
          rows: [
            ['Duyệt', '`for (int i = 1; i <= n; i++) cout << a[i];`', 'In 1 2 3 4 5'],
            ['Đảo mảng', 'Đổi chỗ `a[i]` với `a[n + 1 - i]` khi `i < n + 1 - i`', '5 4 3 2 1'],
            ['Kiểm tra đối xứng', 'Mọi `i` đều có `a[i] == a[n + 1 - i]`', 'Dãy 1 2 3 2 1 đối xứng'],
            ['Dịch vòng trái `k` bước', 'Phần tử mới ở vị trí `i` là `a[(i - 1 + k) % n + 1]`', 'Dịch 2 bước: 3 4 5 1 2'],
            ['Chèn `x` vào vị trí `p`', 'Duyệt từ `a[n]` lùi về `a[p]`, dời từng ô sang phải một ô, rồi gán `a[p] = x` và `n++`', 'Chèn 9 vào vị trí 2: 1 9 2 3 4 5'],
            ['Xóa ô ở vị trí `p`', 'Dời các ô từ `a[p + 1]` đến `a[n]` sang trái một ô, rồi `n--`', 'Xóa vị trí 2: 1 3 4 5'],
          ],
        },
        {
          type: 'p',
          text: '**Mảng đánh dấu** (mảng đếm tần suất) dùng khi các giá trị đều nhỏ, ví dụ không quá $10^6$. Gọi $\\mathit{cnt}[v]$ là số lần giá trị $v$ xuất hiện; mỗi khi đọc được một số `x` thì làm `cnt[x]++`. Ví dụ dãy 2 5 2 7 2 cho $\\mathit{cnt}[2] = 3$, $\\mathit{cnt}[5] = 1$, $\\mathit{cnt}[7] = 1$.',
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
          text: 'Mảng `int a[5]` chỉ có các ô từ `a[0]` đến `a[4]`. Đọc `a[5]` hay `a[-1]` thì C++ không báo lỗi mà lặng lẽ đọc ô nhớ khác. Kết quả là đáp án sai ngẫu nhiên, hoặc chương trình bị dừng với lỗi Runtime Error. Khi chèn phần tử, phải dời từ cuối về đầu, nếu không sẽ ghi đè mất dữ liệu.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo',
          text: 'Khai báo mảng toàn cục có kích thước bằng giới hạn của đề cộng thêm vài ô, ví dụ `const int N = 100005; int a[N];`. Mảng khi đó có sẵn giá trị 0 và không thiếu ô khi dùng chỉ số từ 1. Nếu không muốn đoán trước kích thước, dùng `vector<int> a(n + 1);` (xem bài STL), khi đó `n` đọc từ bàn phím được dùng thoải mái.',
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
    for (int i = n; i >= 1; i--) {
        cout << a[i];
        if (i > 1) cout << " ";   // giữa hai số có dấu cách, sau số cuối thì không
    }
    cout << "\\n";

    // 2) Kiểm tra đối xứng: so a[i] với phần tử đối diện a[n + 1 - i]
    bool sym = true;
    for (int i = 1; i <= n / 2; i++)
        if (a[i] != a[n + 1 - i]) { sym = false; break; }
    cout << (sym ? "YES" : "NO") << "\\n";

    // 3) Dịch vòng trái k bước: k lớn thì chỉ cần k % n
    int s = k % n;
    for (int i = 1; i <= n; i++) b[i] = a[(i - 1 + s) % n + 1];
    for (int i = 1; i <= n; i++) {
        cout << b[i];
        if (i < n) cout << " ";
    }
    cout << "\\n";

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
        'Đảo mảng, kiểm tra đối xứng và dịch vòng đều chạy trong $O(n)$, nghĩa là số bước tỉ lệ với số phần tử $n$. Đếm tần suất tốn $O(n + V)$ cả thời gian lẫn bộ nhớ, với $V$ là giới hạn giá trị, tức hằng `MAXV` trong chương trình. Nhớ lấy `k % n` trước khi dịch, và chỉ dùng mảng đánh dấu khi giá trị đủ nhỏ.',
    },
  ],
};

export default content;
