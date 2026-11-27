import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'bitmask-dp',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Khi trạng thái cần nhớ là **một tập con** của `n` phần tử (`n` nhỏ, thường không quá 20), ta mã hóa tập con thành một số nguyên `mask`: bit thứ `i` bằng 1 nghĩa là phần tử `i` thuộc tập. Ví dụ với `n = 4`, tập `{0, 2, 3}` là `mask = 1101` (hệ 2) `= 13`.',
        },
        {
          type: 'p',
          text: 'Các thao tác cơ bản: kiểm tra `(mask >> i) & 1`, thêm phần tử `mask | (1 << i)`, bỏ phần tử `mask ^ (1 << i)`. Có `2^n` tập con, nên `mask` chạy từ 0 đến `(1 << n) - 1`.',
        },
        {
          type: 'p',
          text: 'Bài mẫu **người du lịch (TSP)**: `n` thành phố, `w[i][j]` là chi phí đi từ `i` đến `j`; xuất phát ở 0, thăm mỗi thành phố đúng một lần rồi quay về 0, tổng chi phí nhỏ nhất. Chỉ cần nhớ **đã thăm tập nào** và **đang đứng ở đâu**: `dp[mask][v]`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Gán mọi `dp[mask][v] = INF`, riêng `dp[1][0] = 0` (mới thăm thành phố 0, đang đứng ở 0).',
            'Duyệt `mask` **tăng dần** (tập lớn hơn luôn có số lớn hơn tập con của nó). Với mỗi `v` thuộc `mask` có `dp[mask][v] < INF`, thử đi tới mọi `u` chưa thuộc `mask`: cập nhật `dp[mask | (1 << u)][u]` bằng `dp[mask][v] + w[v][u]`.',
            'Đáp án là min của `dp[full][v] + w[v][0]` với `full = (1 << n) - 1`.',
            'Ước lượng: có `2^n * n` trạng thái (với `n = 20` là khoảng `2 * 10^7`), mỗi trạng thái thử `n` bước, tổng `O(2^n * n^2)`. Bộ nhớ `2^20 * 20` số `int` khoảng 80 MB.',
          ],
        },
        {
          type: 'table',
          headers: ['Bài', 'Trạng thái', 'Độ phức tạp'],
          rows: [
            ['Phân công `n` việc cho `n` người, chi phí nhỏ nhất', '`dp[mask]`: đã giao các việc trong `mask` cho `popcount(mask)` người đầu', '`O(2^n * n)`'],
            ['Người du lịch (TSP)', '`dp[mask][v]`: đã thăm `mask`, đang ở `v`', '`O(2^n * n^2)`'],
            ['Đếm cách sắp xếp thỏa điều kiện hai phần tử kề nhau', '`dp[mask][last]`: số cách xếp tập `mask`, phần tử cuối là `last`', '`O(2^n * n^2)`'],
            ['Tổng trên tập con (SOS DP)', '`F[mask]` = tổng `A[s]` với mọi `s` là tập con của `mask`', '`O(2^n * n)` thay vì `O(3^n)`'],
          ],
        },
        {
          type: 'p',
          text: 'Mở rộng **SOS DP**: lần lượt xét từng bit `i`; với mọi `mask` có bit `i` bằng 1, cộng `F[mask] += F[mask ^ (1 << i)]`. Sau `n` lượt, `F[mask]` là tổng trên mọi tập con của `mask`.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Dấu hiệu nhận dạng',
          text: 'Giới hạn `n <= 20` (hoặc 15–22) là tín hiệu rất mạnh của bitmask. Dùng `__builtin_popcount(mask)` để đếm số bit 1, và bỏ qua ngay trạng thái `INF` để chạy nhanh hơn nhiều.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Toán tử `&` có độ ưu tiên **thấp hơn** `==`: viết `mask & 1 << i == 0` là sai, phải viết `((mask >> i) & 1) == 0`. Với `n` gần 30 thì `1 << n` dễ tràn và bảng quá lớn, hãy kiểm tra lại giới hạn bộ nhớ.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Người du lịch (TSP) bằng bitmask',
      source: `// Input: n (2 <= n <= 20), sau đó ma trận w[n][n] (0 <= w <= 10^6)
// Output: chi phí nhỏ nhất đi qua mọi thành phố đúng một lần và về 0
#include <bits/stdc++.h>
using namespace std;

const int INF = 1e9;
int n, w[20][20];
int dp[1 << 20][20];   // khoảng 80 MB

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < n; j++) cin >> w[i][j];

    int full = (1 << n) - 1;
    for (int mask = 0; mask <= full; mask++)
        for (int v = 0; v < n; v++) dp[mask][v] = INF;
    dp[1][0] = 0;                              // chỉ mới thăm thành phố 0

    for (int mask = 1; mask <= full; mask++) {
        if (!(mask & 1)) continue;             // mọi hành trình đều chứa 0
        for (int v = 0; v < n; v++) {
            int cur = dp[mask][v];
            if (cur == INF) continue;          // trạng thái không đạt được
            for (int u = 0; u < n; u++) {
                if ((mask >> u) & 1) continue; // u đã thăm
                int nm = mask | (1 << u);
                dp[nm][u] = min(dp[nm][u], cur + w[v][u]);
            }
        }
    }

    int ans = INF;
    for (int v = 1; v < n; v++)
        if (dp[full][v] < INF) ans = min(ans, dp[full][v] + w[v][0]);
    cout << ans << "\\n";
    return 0;
}`,
      explain:
        'Độ phức tạp `O(2^n * n^2)` thời gian và `O(2^n * n)` bộ nhớ. Tổng chi phí không quá `20 * 10^6` nên `int` là đủ; nếu trọng số lớn hơn thì phải chuyển sang `long long` và cân nhắc bộ nhớ.',
    },
  ],
};

export default content;
