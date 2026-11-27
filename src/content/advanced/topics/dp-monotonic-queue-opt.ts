import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'dp-monotonic-queue-opt',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Nhiều bài quy hoạch động có truy hồi dạng sau, trong đó $j$ chạy trong một **cửa sổ** $[i - k, i - 1]$:',
        },
        {
          type: 'math',
          tex: '\\mathit{dp}[i] = \\min_{i - k \\le j \\le i - 1} \\bigl(\\mathit{dp}[j] + f(j)\\bigr) + g(i)',
          caption: 'Truy hồi lấy min trên cửa sổ',
        },
        {
          type: 'p',
          text: 'Tính thẳng mất $O(n k)$. Phần trong ngoặc chỉ phụ thuộc $j$, nên mỗi bước chỉ cần tìm giá trị nhỏ nhất của $\\mathit{dp}[j] + f(j)$ trên một cửa sổ trượt. Deque đơn điệu làm việc này trong $O(1)$ khấu hao mỗi bước. Khấu hao nghĩa là tính trung bình trên cả dãy thao tác: mỗi chỉ số vào và ra deque một lần, nên $n$ bước tốn tổng cộng $O(n)$.',
        },
        {
          type: 'p',
          text: 'Ví dụ: con ếch đứng ở bờ (vị trí 0) và cần nhảy tới hòn đá $n$. Mỗi lần nhảy xa tối đa $k$ ô, đứng lên đá $i$ mất $a[i]$ điểm. Với $n = 6$, $k = 2$, $a = [1, 5, 2, 4, 3, 1]$ thì $\\mathit{dp}[i] = a[i] + \\min(\\mathit{dp}[i-2], \\mathit{dp}[i-1])$. Đáp án là $\\mathit{dp}[6] = 7$, đi qua các đá 1, 3, 5, 6.',
        },
        {
          type: 'p',
          text: 'Điều kiện chọn $j$ có thể khác cửa sổ trượt. Nếu cửa sổ chỉ mở rộng mà không co, tức xét mọi $j < i$, thì giữ một biến **min tiền tố** là đủ. Nếu $j$ phải thỏa một điều kiện theo giá trị, ví dụ $h[j] < h[i]$, thì đặt $\\mathit{dp}[j]$ vào cây phân đoạn (segment tree) hoặc BIT theo khóa $h[j]$. Mỗi lần truy vấn min trên một đoạn khóa mất $O(\\log n)$; với $n = 10^5$ thì $\\log n \\approx 17$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Deque chứa các chỉ số $j$ sao cho $\\mathit{dp}[j]$ tăng dần từ đầu tới cuối. Đầu deque luôn là chỉ số có $\\mathit{dp}$ nhỏ nhất trong cửa sổ.',
            'Tại bước $i$, bỏ các chỉ số ở đầu đã ra khỏi cửa sổ, tức các $j < i - k$.',
            'Gán `dp[i] = a[i] + dp[dq.front()]`, với `dq.front()` là chỉ số ở đầu deque.',
            'Đẩy $i$ vào cuối deque. Trước đó bỏ mọi chỉ số $j$ ở cuối có $\\mathit{dp}[j] \\ge \\mathit{dp}[i]$, vì chúng vừa cũ hơn vừa không nhỏ hơn nên không bao giờ là min nữa.',
          ],
        },
        {
          type: 'p',
          text: 'Bảng dưới chạy tay ví dụ con ếch. Cột thứ ba và cột cuối ghi các chỉ số trong deque, từ đầu tới cuối.',
        },
        {
          type: 'table',
          headers: ['$i$', '$a[i]$', 'Trước khi tính', '$\\mathit{dp}[i]$', 'Sau khi đẩy $i$'],
          rows: [
            ['1', '1', '0', '$1 + 0 = 1$', '0, 1'],
            ['2', '5', '0, 1', '$5 + 0 = 5$', '0, 1, 2'],
            ['3', '2', '1, 2 (bỏ 0)', '$2 + 1 = 3$', '1, 3 (bỏ 2)'],
            ['4', '4', '3 (bỏ 1)', '$4 + 3 = 7$', '3, 4'],
            ['5', '3', '3, 4', '$3 + 3 = 6$', '3, 5 (bỏ 4)'],
            ['6', '1', '5 (bỏ 3)', '$1 + 6 = 7$', '5, 6'],
          ],
        },
        {
          type: 'table',
          headers: ['Điều kiện chọn $j$', 'Công cụ', 'Độ phức tạp'],
          rows: [
            ['Cửa sổ trượt $[i - k, i - 1]$', 'Deque đơn điệu', '$O(n)$'],
            ['Mọi $j < i$', 'Biến min tiền tố', '$O(n)$'],
            ['Theo giá trị, ví dụ $h[j] < h[i]$', 'Segment tree hoặc BIT trên khóa $h$', '$O(n \\log n)$'],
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
          text: 'Viết công thức ra giấy, tách phần chỉ phụ thuộc $i$ ra ngoài $\\min$. Nếu phần còn lại chỉ phụ thuộc $j$ và tập các $j$ là một đoạn trượt thì dùng deque. Nếu tập đó không phải một đoạn thì nghĩ tới segment tree.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Deque lưu **chỉ số** chứ không lưu giá trị, để còn biết phần tử nào đã ra khỏi cửa sổ. Phải bỏ phần tử hết hạn trước khi đọc `dq.front()`. Dùng `long long` cho `dp` vì tổng chi phí có thể vượt $2^{31}$.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Ếch nhảy đá: lấy min trên cửa sổ trượt bằng deque',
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
        'Mỗi chỉ số vào và ra khỏi deque tối đa một lần nên tổng thời gian là $O(n)$, so với $O(n k)$ khi tính thẳng. Khi đọc `dq.front()`, deque không bao giờ rỗng vì chỉ số $i - 1$ luôn còn trong cửa sổ.',
    },
  ],
};

export default content;
