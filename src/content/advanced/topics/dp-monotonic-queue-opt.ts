import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'dp-monotonic-queue-opt',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Nhiều bài QHĐ có công thức dạng `dp[i] = min(dp[j] + f(j)) + g(i)` với `j` chạy trong một **cửa sổ** `[i - k, i - 1]`. Tính thẳng mất `O(n·k)`. Nhận xét then chốt: phần trong ngoặc chỉ phụ thuộc `j`, nên bài toán chỉ còn là **tìm min trong cửa sổ trượt** — đúng việc của deque đơn điệu, mỗi bước `O(1)` trung bình.',
        },
        {
          type: 'p',
          text: 'Ví dụ: con ếch đứng ở bờ (vị trí 0), cần nhảy tới hòn đá `n`, mỗi lần nhảy xa tối đa `k` ô, đứng lên đá `i` mất `a[i]` điểm. Với `n = 6`, `k = 2`, `a = [1, 5, 2, 4, 3, 1]`: `dp[i] = a[i] + min(dp[i-2], dp[i-1])`, đáp án `dp[6] = 7` (đi qua đá 1, 3, 5, 6).',
        },
        {
          type: 'p',
          text: 'Khi điều kiện chọn `j` phức tạp hơn: nếu cửa sổ chỉ mở rộng mà không co (`j < i`) thì giữ **min tiền tố** là đủ; nếu `j` phải thoả điều kiện theo giá trị (ví dụ `h[j] < h[i]`) thì đặt `dp[j]` vào **segment tree / BIT** theo khoá `h[j]` và truy vấn min trên đoạn khoá.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Deque chứa các chỉ số `j` sao cho `dp[j]` **tăng dần** từ đầu tới cuối; đầu deque luôn là min của cửa sổ.',
            'Tại bước `i`: bỏ các chỉ số ở đầu đã ra khỏi cửa sổ (`j < i - k`).',
            'Tính `dp[i] = a[i] + dp[front]`.',
            'Đẩy `i` vào cuối: trước đó bỏ mọi chỉ số cuối có `dp ≥ dp[i]` (chúng vừa cũ hơn vừa không nhỏ hơn nên không bao giờ là min nữa).',
          ],
        },
        {
          type: 'table',
          headers: ['i', 'a[i]', 'Deque trước khi tính (chỉ số)', 'dp[i]', 'Deque sau khi đẩy i'],
          rows: [
            ['1', '1', '0', '1 + 0 = 1', '0, 1'],
            ['2', '5', '0, 1', '5 + 0 = 5', '0, 1, 2'],
            ['3', '2', '1, 2 (bỏ 0)', '2 + 1 = 3', '1, 3 (bỏ 2)'],
            ['4', '4', '3 (bỏ 1)', '4 + 3 = 7', '3, 4'],
            ['5', '3', '3, 4', '3 + 3 = 6', '3, 5 (bỏ 4)'],
            ['6', '1', '5 (bỏ 3)', '1 + 6 = 7', '5, 6'],
          ],
        },
        {
          type: 'table',
          headers: ['Điều kiện chọn j', 'Công cụ', 'Độ phức tạp'],
          rows: [
            ['Cửa sổ trượt `[i-k, i-1]`', 'Deque đơn điệu', '`O(n)`'],
            ['Mọi `j < i`', 'Biến min tiền tố', '`O(n)`'],
            ['Theo giá trị, ví dụ `h[j] < h[i]`', 'Segment tree / BIT trên khoá `h`', '`O(n log n)`'],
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
          title: 'Cách nhận dạng',
          text: 'Viết công thức ra giấy, tách thành phần chỉ phụ thuộc `i` ra ngoài `min`. Nếu phần còn lại chỉ phụ thuộc `j` và tập `j` là một đoạn trượt thì dùng deque; nếu không phải đoạn thì nghĩ tới segment tree.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Deque lưu **chỉ số**, không lưu giá trị, để còn biết phần tử nào đã ra khỏi cửa sổ. Phải bỏ phần tử hết hạn **trước** khi đọc `front`. Dùng `long long` cho `dp` vì tổng chi phí có thể vượt `2^31`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Ếch nhảy đá: dp min trên cửa sổ trượt bằng deque',
      source: `// Input: n k, rồi n số a[1..n] (chi phí đứng trên từng hòn đá)
// Output: chi phí nhỏ nhất đi từ bờ (vị trí 0) tới đá n, mỗi bước nhảy <= k ô
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, k;
    cin >> n >> k;
    vector<long long> a(n + 1), dp(n + 1);
    for (int i = 1; i <= n; i++) cin >> a[i];

    dp[0] = 0;
    deque<int> dq; // chỉ số j, dp[j] tăng dần từ đầu tới cuối
    dq.push_back(0);
    for (int i = 1; i <= n; i++) {
        // bỏ các j đã ra khỏi cửa sổ [i - k, i - 1]
        while (dq.front() < i - k) dq.pop_front();
        dp[i] = a[i] + dp[dq.front()];
        // j cũ hơn mà dp không nhỏ hơn thì không bao giờ là min nữa
        while (!dq.empty() && dp[dq.back()] >= dp[i]) dq.pop_back();
        dq.push_back(i);
    }
    cout << dp[n] << "\\n";
    return 0;
}
`,
      explain:
        'Mỗi chỉ số vào và ra khỏi deque tối đa một lần nên tổng thời gian `O(n)` thay vì `O(n·k)`. Deque không bao giờ rỗng khi đọc `front` vì `i - 1` luôn còn trong cửa sổ.',
    },
  ],
};

export default content;
