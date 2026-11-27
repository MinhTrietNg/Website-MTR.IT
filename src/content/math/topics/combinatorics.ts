import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'combinatorics',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Tổ hợp là môn **đếm số cách** mà không phải liệt kê từng cách. Có hai quy tắc nền tảng:',
        },
        {
          type: 'list',
          items: [
            '**Quy tắc cộng:** việc có thể làm theo cách A **hoặc** cách B (không trùng nhau) thì số cách là `A + B`. Đi học bằng 3 tuyến xe buýt hoặc 2 tuyến tàu: `3 + 2 = 5` cách.',
            '**Quy tắc nhân:** việc gồm bước 1 **rồi** bước 2 thì số cách là `A * B`. Có 3 áo và 4 quần: `3 * 4 = 12` bộ đồ.',
          ],
        },
        {
          type: 'p',
          text: 'Từ quy tắc nhân, ta có ba công thức quen thuộc. Ví dụ với 4 bạn An, Bình, Chi, Dũng:',
        },
        {
          type: 'table',
          headers: ['Tên', 'Ý nghĩa', 'Công thức', 'Ví dụ n = 4'],
          rows: [
            ['Hoán vị `P(n)`', 'Xếp n người thành một hàng', '`n!`', '`4! = 24`'],
            ['Chỉnh hợp `A(n, k)`', 'Chọn k người **có thứ tự** (lớp trưởng, lớp phó)', '`n! / (n - k)!`', '`A(4, 2) = 4 * 3 = 12`'],
            ['Tổ hợp `C(n, k)`', 'Chọn k người **không thứ tự** (một nhóm trực nhật)', '`n! / (k! (n - k)!)`', '`C(4, 2) = 12 / 2 = 6`'],
          ],
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'p',
          text: 'Giai thừa lớn rất nhanh, và phép chia không lấy dư trực tiếp được. Với `n <= 5000`, ta tính `C(n, k) mod m` chỉ bằng **phép cộng** nhờ **tam giác Pascal**: `C(n, k) = C(n - 1, k - 1) + C(n - 1, k)`. Lý do: xét bạn cuối cùng, hoặc bạn ấy được chọn (còn chọn `k - 1` trong `n - 1` bạn), hoặc không được chọn (chọn đủ `k` trong `n - 1` bạn).',
        },
        {
          type: 'steps',
          items: [
            'Gán `C[i][0] = 1` với mọi `i` (chọn 0 người: 1 cách).',
            'Với `i` từ 1 đến `n`, `j` từ 1 đến `i`: `C[i][j] = (C[i-1][j-1] + C[i-1][j]) % MOD`.',
            'Ô nằm ngoài tam giác (`j > i`) bằng 0. Độ phức tạp `O(n^2)` thời gian và bộ nhớ.',
          ],
        },
        {
          type: 'table',
          headers: ['n', 'C(n, 0) ... C(n, n)'],
          rows: [
            ['0', '1'],
            ['1', '1 1'],
            ['2', '1 2 1'],
            ['3', '1 3 3 1'],
            ['4', '1 4 **6** 4 1'],
            ['5', '1 5 10 10 5 1'],
          ],
        },
        {
          type: 'p',
          text: 'Mỗi số bằng tổng hai số ngay trên nó, ví dụ `6 = 3 + 3`. Khi `n` tới `10^6` thì bảng quá lớn; cách tính `C(n, k)` trong `O(1)` bằng giai thừa sẽ học ở bài nghịch đảo modulo.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Nhận dạng nhanh',
          text: 'Hỏi "có quan tâm thứ tự không?". Có thứ tự thì dùng chỉnh hợp, không thì dùng tổ hợp. Nhớ `C(n, k) = C(n, n - k)`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Bảng `int C[5001][5001]` tốn khoảng 100 MB, hãy kiểm tra giới hạn bộ nhớ; nếu chỉ cần một hàng thì dùng mảng một chiều và duyệt `j` từ lớn về nhỏ. Đừng tính `n!` rồi chia: giai thừa tràn `long long` từ `21!`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Tam giác Pascal, trả lời nhiều truy vấn C(n, k) mod 1e9+7',
      source: `// Input: q, tiếp theo q dòng "n k" (0 <= n <= 5000, k >= 0)
// Output: C(n, k) mod 1e9+7 cho từng truy vấn (bằng 0 nếu k > n)
#include <bits/stdc++.h>
using namespace std;

const int MOD = 1e9 + 7;
const int N = 5001;
int C[N][N];  // khoảng 100 MB, biến toàn cục nên được gán sẵn 0

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    for (int i = 0; i < N; i++) {
        C[i][0] = 1;
        for (int j = 1; j <= i; j++) {
            // chọn hoặc không chọn phần tử thứ i
            C[i][j] = (C[i - 1][j - 1] + C[i - 1][j]) % MOD;
        }
    }
    int q;
    cin >> q;
    while (q--) {
        int n, k;
        cin >> n >> k;
        if (k < 0 || k > n) cout << 0 << '\\n';
        else cout << C[n][k] << '\\n';
    }
    return 0;
}
`,
      explain:
        'Tiền xử lý `O(N^2)` rồi mỗi truy vấn `O(1)`. Tổng hai số nhỏ hơn `10^9 + 7` vẫn vừa `int` (dưới `2.1 * 10^9`), nhưng nếu đổi sang modulo lớn hơn thì phải dùng `long long`.',
    },
  ],
};

export default content;
