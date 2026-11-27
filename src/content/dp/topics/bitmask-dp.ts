import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'bitmask-dp',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Khi trạng thái cần nhớ là một tập con của $n$ phần tử ($n$ nhỏ, thường không quá 20), ta mã hóa tập con thành một số nguyên $\\mathit{mask}$. Bit thứ $i$ bằng 1 nghĩa là phần tử $i$ thuộc tập. Ví dụ với $n = 4$, tập $\\{0, 2, 3\\}$ ứng với $\\mathit{mask} = 1101_2 = 13$.',
        },
        {
          type: 'p',
          text: 'Các thao tác cơ bản viết bằng phép bit của C++: kiểm tra phần tử $i$ bằng `(mask >> i) & 1`, thêm phần tử bằng `mask | (1 << i)`, bỏ phần tử bằng `mask ^ (1 << i)`. Có $2^n$ tập con, nên $\\mathit{mask}$ chạy từ 0 đến $2^n - 1$, trong code là `(1 << n) - 1`.',
        },
        {
          type: 'p',
          text: 'Bài mẫu **người du lịch (TSP)**: có $n$ thành phố, $w[i][j]$ là chi phí đi từ $i$ đến $j$. Xuất phát ở thành phố 0, thăm mỗi thành phố đúng một lần rồi quay về 0, sao cho tổng chi phí nhỏ nhất. Ta chỉ cần nhớ đã thăm tập nào và đang đứng ở đâu, tức trạng thái $\\mathit{dp}[\\mathit{mask}][v]$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Gán mọi $\\mathit{dp}[\\mathit{mask}][v] = +\\infty$, riêng $\\mathit{dp}[1][0] = 0$ (mới thăm thành phố 0 và đang đứng ở 0).',
            'Duyệt $\\mathit{mask}$ tăng dần, vì mọi tập con thật sự của $\\mathit{mask}$ đều có số nhỏ hơn $\\mathit{mask}$. Với mỗi $v$ thuộc $\\mathit{mask}$ có $\\mathit{dp}[\\mathit{mask}][v] < +\\infty$, thử đi tới mọi $u$ chưa thuộc $\\mathit{mask}$.',
            'Cập nhật $\\mathit{dp}[\\mathit{mask} \\cup \\{u\\}][u]$ bằng $\\mathit{dp}[\\mathit{mask}][v] + w[v][u]$ nếu giá trị này nhỏ hơn. Trong code, tập $\\mathit{mask}$ thêm phần tử $u$ là `mask | (1 << u)`.',
            'Đáp án là giá trị nhỏ nhất của $\\mathit{dp}[\\mathit{full}][v] + w[v][0]$, với $\\mathit{full} = 2^n - 1$ là tập mọi thành phố.',
            'Có $2^n \\cdot n$ trạng thái (với $n = 20$ là khoảng $2 \\cdot 10^7$), mỗi trạng thái thử $n$ bước, tổng cộng $O(2^n \\cdot n^2)$. Bảng $2^{20} \\cdot 20$ số `int` chiếm khoảng 80 MB.',
          ],
        },
        {
          type: 'table',
          headers: ['Bài', 'Trạng thái', 'Độ phức tạp'],
          rows: [
            ['Phân công $n$ việc cho $n$ người, chi phí nhỏ nhất', '$\\mathit{dp}[\\mathit{mask}]$: đã giao các việc trong $\\mathit{mask}$ cho $k$ người đầu, với $k$ là số bit 1 của $\\mathit{mask}$', '$O(2^n \\cdot n)$'],
            ['Người du lịch (TSP)', '$\\mathit{dp}[\\mathit{mask}][v]$: đã thăm $\\mathit{mask}$, đang ở $v$', '$O(2^n \\cdot n^2)$'],
            ['Đếm cách sắp xếp thỏa điều kiện giữa hai phần tử kề nhau', '$\\mathit{dp}[\\mathit{mask}][\\mathit{last}]$: số cách xếp tập $\\mathit{mask}$ với phần tử cuối là $\\mathit{last}$', '$O(2^n \\cdot n^2)$'],
            ['Tổng trên tập con (SOS DP)', '$F[\\mathit{mask}]$ là tổng các $A[s]$ với mọi tập con $s$ của $\\mathit{mask}$', '$O(2^n \\cdot n)$, so với $O(3^n)$ khi duyệt thẳng'],
          ],
        },
        {
          type: 'p',
          text: 'Cách tính SOS DP: lần lượt xét từng bit $i$. Với mọi $\\mathit{mask}$ có bit $i$ bằng 1, chạy `F[mask] += F[mask ^ (1 << i)]`. Sau $n$ lượt, $F[\\mathit{mask}]$ là tổng trên mọi tập con của $\\mathit{mask}$.',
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
          text: 'Giới hạn $n \\le 20$ (đôi khi từ 15 đến 22) là dấu hiệu thường gặp của quy hoạch động bitmask. Dùng `__builtin_popcount(mask)` để đếm số bit 1. Bỏ qua ngay các trạng thái chưa đạt được (bằng `INF`) để bớt phép tính thừa.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Toán tử `&` có độ ưu tiên thấp hơn `==`. Viết `mask & 1 << i == 0` là sai, phải viết `((mask >> i) & 1) == 0`. Khi $n$ gần 30 thì `1 << n` dễ tràn và bảng quá lớn, nên kiểm tra lại giới hạn bộ nhớ.',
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
        'Độ phức tạp $O(2^n \\cdot n^2)$ thời gian và $O(2^n \\cdot n)$ bộ nhớ. Tổng chi phí không quá $20 \\cdot 10^6$ nên `int` là đủ. Nếu trọng số lớn hơn thì phải chuyển sang `long long` và tính lại bộ nhớ.',
    },
  ],
};

export default content;
