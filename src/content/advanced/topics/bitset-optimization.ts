import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'bitset-optimization',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '`std::bitset<N>` lưu một dãy $N$ bit, đóng gói thành các số 64 bit. Các phép `&`, `|`, `^`, `<<`, `>>` và hàm `count()` xử lý 64 bit trong một phép tính. Vì vậy một phép trên cả dãy tốn khoảng $N/64$ phép tính thay vì $N$. Thuật toán không đổi, chỉ có hằng số được chia cho 64.',
        },
        {
          type: 'p',
          text: 'Ví dụ với bài tổng con (subset sum), bit thứ $s$ bằng 1 khi chọn được vài số có tổng đúng bằng $s$. Ban đầu chỉ có bit 0 bằng 1. Thêm số $x$ thì mọi tổng cũ $s$ sinh thêm tổng $s + x$, và chương trình làm việc đó bằng một câu lệnh: `b |= b << x`.',
        },
        {
          type: 'p',
          text: 'Với $a = [2, 3, 7]$: sau số 2 có các tổng $\\{0, 2\\}$; sau số 3 có $\\{0, 2, 3, 5\\}$; sau số 7 có $\\{0, 2, 3, 5, 7, 9, 10, 12\\}$, tức 8 tổng.',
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
            ['Tổng con, $n$ số, tổng tối đa $S$', '$O(n S)$', '`b |= b << a[i]`, chạy trong $O(n S / 64)$'],
            ['Bao đóng bắc cầu (ai tới được ai)', 'Floyd $O(n^3)$', 'Nếu $i$ tới được $k$ thì `reach[i] |= reach[k]`, chạy trong $O(n^3 / 64)$'],
            ['Đếm tam giác trong đồ thị $n$ đỉnh, $m$ cạnh', 'Thử mọi bộ ba, $O(n^3)$', 'Với mỗi cạnh $(u, v)$ tính `(adj[u] & adj[v]).count()`, chạy trong $O(m n / 64)$'],
          ],
        },
        {
          type: 'steps',
          items: [
            'Ước lượng độ phức tạp của cách thường, ví dụ $n S = 2000 \\cdot 10^5 = 2 \\cdot 10^8$ phép tính.',
            'Kiểm tra vòng lặp trong cùng có phải một phép AND, OR, XOR hay dịch bit trên cả mảng 0/1 hay không.',
            'Nếu có, thay mảng `bool` bằng `bitset<MAXS>`. Chi phí còn khoảng $2 \\cdot 10^8 / 64 \\approx 3 \\cdot 10^6$ phép tính trên số 64 bit, chạy dưới 0,1 giây.',
            'Kích thước bitset phải là **hằng số lúc biên dịch**, nên chọn theo giới hạn lớn nhất của đề.',
          ],
        },
        {
          type: 'p',
          text: 'Cách ước lượng nhanh: cách thường cỡ $10^{10}$ phép tính thì chia 64 còn khoảng $1{,}6 \\cdot 10^8$ phép tính đơn giản, thường vẫn chạy kịp trong 1 đến 2 giây. Cách thường cỡ $10^{12}$ thì bitset không cứu được, cần thuật toán khác.',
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
          text: 'Nghĩ tới bitset khi trạng thái là mảng 0/1 và phép chuyển là OR cả một hàng hoặc dịch cả mảng. Giới hạn kiểu $n, S \\le 10^5$, hoặc $n \\le 2000$ với lời giải $O(n^3)$, cũng là dấu hiệu rõ. Các hàm `count()`, `any()`, `_Find_first()`, `_Find_next(i)` cũng chạy theo từng khối 64 bit.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Khai báo `bitset<N>` cỡ lớn làm biến cục bộ trong hàm dễ tràn stack, nên đặt nó ở phạm vi toàn cục. Mảng `bitset<2000> reach[2000]` chỉ tốn 0,5 MB, nhưng `bitset<100000>` nhân với $10^5$ hàng thì vượt giới hạn bộ nhớ. Truy cập từng bit bằng `b[i]` trong vòng lặp thì không được tăng tốc.',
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
      explain: 'Mỗi số tốn khoảng `MAXS / 64` phép tính trên số 64 bit, nên tổng thời gian là $O(n S / 64)$, với $S$ là tổng lớn nhất. Bộ nhớ chỉ `MAXS / 8` byte. Kích thước bitset phải là hằng số và nên đặt toàn cục.',
    },
  ],
};

export default content;
