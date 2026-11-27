import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'interval-dp',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Quy hoạch động trên đoạn dùng trạng thái `dp[l][r]`: đáp án tối ưu cho **riêng đoạn** `a[l..r]`. Đoạn dài được ghép từ các đoạn ngắn hơn nằm bên trong nó, nên ta tính theo **độ dài tăng dần**: mọi đoạn dài 1, rồi dài 2, …, cuối cùng là đoạn `[1, n]`.',
        },
        {
          type: 'p',
          text: 'Bài mẫu **gộp đá**: có `n` đống đá xếp hàng, mỗi lần gộp hai đống **kề nhau**, tốn chi phí bằng tổng số đá của hai đống. Hỏi chi phí nhỏ nhất để gộp thành một đống. Nhận xét: lần gộp cuối cùng của đoạn `[l, r]` luôn ghép hai khối `[l, k]` và `[k+1, r]`, tốn đúng `sum(l, r)` dù `k` là bao nhiêu.',
        },
        {
          type: 'p',
          text: 'Vậy `dp[l][r] = min(dp[l][k] + dp[k+1][r]) + sum(l, r)` với `l <= k < r`, và `dp[i][i] = 0`. Ví dụ `a = [1, 2, 3]`: gộp `1+2` (tốn 3) rồi `3+3` (tốn 6), tổng 9 là tốt nhất.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Gán `dp[i][i]` theo trường hợp cơ sở (gộp đá: 0). Tính mảng cộng dồn để có `sum(l, r)` trong `O(1)`.',
            'Cho `len` chạy từ 2 đến `n`; với mỗi `l`, đặt `r = l + len - 1`.',
            'Thử mọi điểm chia `k` từ `l` đến `r - 1`, lấy giá trị tốt nhất. Lúc này `dp[l][k]` và `dp[k+1][r]` đều là đoạn ngắn hơn, đã tính xong.',
            'Đáp án là `dp[1][n]`. Có `O(n^2)` trạng thái, mỗi trạng thái thử `O(n)` điểm chia, tổng `O(n^3)`: chạy tốt với `n` cỡ 400–500.',
          ],
        },
        {
          type: 'table',
          headers: ['Bài', 'Ý nghĩa dp[l][r]', 'Chuyển trạng thái'],
          rows: [
            ['Gộp đá', 'Chi phí nhỏ nhất gộp đoạn thành 1 đống', '`min(dp[l][k] + dp[k+1][r]) + sum(l, r)`'],
            ['Nhân chuỗi ma trận (ma trận i cỡ `d[i-1] x d[i]`)', 'Số phép nhân ít nhất cho tích ma trận l..r', '`min(dp[l][k] + dp[k+1][r] + d[l-1] * d[k] * d[r])`'],
            ['Xâu con đối xứng dài nhất', 'Độ dài dài nhất trong `s[l..r]`', 'Nếu `s[l] == s[r]`: `dp[l+1][r-1] + 2`; ngược lại `max(dp[l+1][r], dp[l][r-1])`'],
            ['Ít ký tự chèn nhất để thành xâu đối xứng', 'Số ký tự cần chèn vào `s[l..r]`', 'Nếu `s[l] == s[r]`: `dp[l+1][r-1]`; ngược lại `1 + min(dp[l+1][r], dp[l][r-1])`'],
            ['Xóa dãy', 'Số lần xóa ít nhất để xóa hết đoạn', 'Xét `a[l]` bị xóa một mình, hoặc bị xóa **cùng lượt** với một `a[k]` bằng nó ở trong đoạn'],
          ],
        },
        {
          type: 'p',
          text: 'Chạy tay gộp đá với `a = [1, 2, 3, 4]`: đoạn dài 2 có `dp = 3, 5, 7`; đoạn dài 3 có `dp[1][3] = 9`, `dp[2][4] = 14`; cuối cùng `dp[1][4] = min(0 + 14, 3 + 7, 9 + 0) + 10 = 19`. So với LCS, bảng cũng hai chiều nhưng mỗi ô phải **thử mọi điểm chia**.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo cài đặt',
          text: 'Vòng ngoài cùng luôn là `len`, không phải `l`. Nếu thích viết vòng theo `l`, hãy cho `l` chạy **giảm dần** từ `n` về 1 và `r` chạy tăng từ `l`. Khi bí, có thể viết đệ quy có nhớ `solve(l, r)` cho chắc thứ tự.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Duyệt `l` tăng dần với `r` tăng dần sẽ dùng `dp[k+1][r]` khi nó **chưa được tính**. Tổng chi phí có thể vượt `int`, dùng `long long`. Đá xếp **vòng tròn** thì nhân đôi dãy và lấy min các đoạn dài `n`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Gộp đá: quy hoạch động trên đoạn O(n^3)',
      source: `// Input: n (n <= 400), sau đó n số a[1..n] là số đá mỗi đống
// Output: chi phí nhỏ nhất để gộp tất cả thành một đống
#include <bits/stdc++.h>
using namespace std;

int n;
long long P[405], dp[405][405];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n;
    for (int i = 1; i <= n; i++) {
        long long x; cin >> x;
        P[i] = P[i - 1] + x;
    }
    // dp[i][i] = 0 vì mảng toàn cục đã bằng 0
    for (int len = 2; len <= n; len++) {          // độ dài tăng dần
        for (int l = 1; l + len - 1 <= n; l++) {
            int r = l + len - 1;
            long long best = LLONG_MAX;
            for (int k = l; k < r; k++)           // điểm chia của lần gộp cuối
                best = min(best, dp[l][k] + dp[k + 1][r]);
            dp[l][r] = best + (P[r] - P[l - 1]);
        }
    }
    cout << dp[1][n] << "\\n";
    return 0;
}`,
      explain:
        'Độ phức tạp `O(n^3)` thời gian và `O(n^2)` bộ nhớ. Chú ý vòng ngoài là độ dài đoạn để mọi đoạn con đã có kết quả trước khi được dùng.',
    },
  ],
};

export default content;
