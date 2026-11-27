import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'inclusion-exclusion',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Khi đếm các phần tử thỏa ít nhất một trong nhiều điều kiện, cộng thẳng số lượng của từng điều kiện sẽ bị đếm trùng. **Nguyên lý bao hàm loại trừ** sửa lỗi đó: cộng kích thước các tập đơn, trừ các giao đôi, cộng lại các giao ba, cứ thế đổi dấu.',
        },
        {
          type: 'p',
          text: 'Gọi $A_i$ là tập các phần tử thỏa điều kiện thứ $i$, với $i$ từ 1 đến $k$. Ký hiệu $\\lvert A \\rvert$ là số phần tử của tập $A$, còn $A \\cup B$ và $A \\cap B$ là hợp và giao của hai tập. Khi đó:',
        },
        {
          type: 'math',
          tex: '\\begin{aligned} \\lvert A_1 \\cup \\cdots \\cup A_k \\rvert &= \\sum_{i} \\lvert A_i \\rvert - \\sum_{i < j} \\lvert A_i \\cap A_j \\rvert \\\\ &\\quad + \\sum_{i < j < l} \\lvert A_i \\cap A_j \\cap A_l \\rvert - \\cdots \\end{aligned}',
          caption: 'Nguyên lý bao hàm loại trừ',
        },
        {
          type: 'p',
          text: 'Mỗi dấu tổng cộng mọi giao cùng cỡ: tổng đầu lấy trên mọi $i$, tổng thứ hai trên mọi cặp $i < j$, tổng thứ ba trên mọi bộ ba $i < j < l$. Một giao gồm $t$ tập mang dấu cộng nếu $t$ lẻ, mang dấu trừ nếu $t$ chẵn.',
        },
        {
          type: 'p',
          text: 'Lấy ví dụ đếm các số từ 1 đến 30 không chia hết cho 2, 3 và 5. Số chia hết cho ít nhất một trong ba số là $(15 + 10 + 6) - (5 + 3 + 2) + 1 = 22$. Vậy đáp án là $30 - 22 = 8$, gồm các số 1, 7, 11, 13, 17, 19, 23, 29.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Đánh số $k$ điều kiện từ 0 đến $k - 1$. Mỗi tập con các điều kiện ứng với một giá trị `mask` từ 1 đến $2^k - 1$, bit thứ $i$ bật nghĩa là có điều kiện thứ $i$.',
            'Với mỗi `mask`, tính số phần tử của phần giao. Với điều kiện chia hết cho các số nguyên tố cho trước, phần giao có $\\lfloor N/P \\rfloor$ phần tử, với $P$ là tích các số được chọn. Ở đây $\\lfloor x \\rfloor$ là phần nguyên của $x$.',
            'Nếu `__builtin_popcount(mask)` lẻ, tức `mask` chọn một số lẻ điều kiện, thì cộng; chẵn thì trừ. Tổng thu được là số phần tử thỏa ít nhất một điều kiện.',
            'Muốn đếm phần tử không thỏa điều kiện nào thì lấy tổng số phần tử trừ đi kết quả trên. Độ phức tạp là $O(2^k \\cdot k)$.',
          ],
        },
        {
          type: 'p',
          text: 'Bảng dưới gom ba dạng hay gặp, với $D(n)$ là số hoán vị của $n$ phần tử không có điểm bất động. Ký hiệu $\\binom{k}{i}$ là số cách chọn $i$ phần tử từ $k$ phần tử (SGK viết $C_k^i$), còn $n!$ là tích $1 \\cdot 2 \\cdots n$.',
        },
        {
          type: 'table',
          headers: ['Bài toán', 'Tập $A_i$', 'Công thức'],
          rows: [
            [
              'Số từ 1 đến $N$ không chia hết cho $p_1, \\dots, p_k$',
              'Các số chia hết cho $p_i$',
              'Tổng của $(-1)^{\\lvert S \\rvert} \\lfloor N/P_S \\rfloor$ trên mọi tập con $S$ của các $p_i$, với $P_S$ là tích các số trong $S$',
            ],
            [
              'Toàn ánh từ tập $n$ phần tử lên tập $k$ phần tử',
              'Phần tử thứ $i$ của đích không được dùng',
              'Tổng của $(-1)^i \\binom{k}{i} (k - i)^n$ với $i$ từ 0 đến $k$',
            ],
            [
              'Hoán vị không có điểm bất động, đếm được $D(n)$',
              'Vị trí $i$ giữ nguyên',
              'Tổng của $(-1)^i \\binom{n}{i} (n - i)!$ với $i$ từ 0 đến $n$; hoặc $D(n) = (n - 1)(D(n - 1) + D(n - 2))$',
            ],
            [
              'Ví dụ nhỏ',
              '',
              '$D(1) = 0$, $D(2) = 1$, $D(3) = 2$, $D(4) = 9$; toàn ánh từ 3 phần tử lên 2 phần tử có $8 - 2 + 0 = 6$',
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
          title: 'Nhận dạng bài',
          text: 'Bao hàm loại trừ hợp với đề đếm số không chia hết cho số nào trong một tập. Đề yêu cầu mỗi loại xuất hiện ít nhất một lần, hay không ai về đúng chỗ của mình, cũng vậy. Khi mọi giao gồm $i$ tập có cùng kích thước, như ở bài toàn ánh hay $D(n)$, ta gộp chúng bằng hệ số $\\binom{k}{i}$. Khi đó không cần duyệt $2^k$ giá trị của `mask`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Tích các số được chọn có thể vượt $10^{18}$ và tràn `long long`. Trước mỗi phép nhân, code mẫu kiểm tra `prod > n / p[i]`; nếu đúng thì tích vượt giới hạn trên, phần giao rỗng và bỏ qua `mask` đó. Khi tính theo modulo, cộng thêm `MOD` sau phép trừ để kết quả không âm.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đếm số từ 1 đến N không chia hết cho các số nguyên tố cho trước',
      source: `// Input: N k (N <= 1e18, k <= 20), dòng sau là k số nguyên tố phân biệt
// Output: số lượng x trong [1, N] không chia hết cho số nào trong k số
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    long long n;
    int k;
    cin >> n >> k;
    vector<long long> p(k);
    for (auto &x : p) cin >> x;

    long long bad = 0; // số phần tử chia hết cho ít nhất một p[i]
    for (int mask = 1; mask < (1 << k); mask++) {
        long long prod = 1;
        bool tooBig = false;
        for (int i = 0; i < k; i++) {
            if (mask >> i & 1) {
                // kiểm tra trước khi nhân để không tràn số
                if (prod > n / p[i]) { tooBig = true; break; }
                prod *= p[i];
            }
        }
        if (tooBig) continue; // tích > N thì phần giao rỗng
        long long cnt = n / prod;
        if (__builtin_popcount(mask) % 2 == 1) bad += cnt; // lẻ: cộng
        else bad -= cnt;                                   // chẵn: trừ
    }
    cout << n - bad << "\\n";
    return 0;
}`,
      explain:
        'Độ phức tạp $O(2^k \\cdot k)$; với $k \\le 20$ là khoảng $2 \\cdot 10^7$ phép tính. Hai chỗ cần chú ý: dấu cộng hay trừ theo số bit bật của `mask`, và kiểm tra tràn số trước mỗi phép nhân.',
    },
  ],
};

export default content;
