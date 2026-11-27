import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'lcs-edit-distance',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Xâu con chung dài nhất** (LCS) của hai xâu `a` và `b` là xâu dài nhất có thể lấy ra từ cả hai bằng cách xóa bớt ký tự, giữ nguyên thứ tự. Ví dụ `a = "ACBD"`, `b = "ABCD"` có LCS dài 3, chẳng hạn `"ABD"`.',
        },
        {
          type: 'p',
          text: 'Ta gọi `dp[i][j]` là đáp án khi chỉ xét `i` ký tự đầu của `a` và `j` ký tự đầu của `b`. Chỉ cần nhìn **ký tự cuối** của hai phần đầu này: nếu chúng bằng nhau thì ghép được thêm 1 ký tự; nếu khác nhau thì bỏ ký tự cuối của một trong hai xâu.',
        },
        {
          type: 'p',
          text: '**Khoảng cách sửa xâu** (edit distance) là số phép ít nhất (thêm, xóa, thay một ký tự) để biến `a` thành `b`. Bảng cũng có dạng `dp[i][j]`, chỉ khác công thức.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'LCS: `dp[0][j] = dp[i][0] = 0`. Nếu `a[i] == b[j]` thì `dp[i][j] = dp[i-1][j-1] + 1`, ngược lại `dp[i][j] = max(dp[i-1][j], dp[i][j-1])`.',
            'Sửa xâu: `dp[i][0] = i` (xóa hết), `dp[0][j] = j` (thêm hết). Nếu `a[i] == b[j]` thì `dp[i][j] = dp[i-1][j-1]`, ngược lại lấy 1 + nhỏ nhất của `dp[i-1][j]` (xóa), `dp[i][j-1]` (thêm), `dp[i-1][j-1]` (thay).',
            'Điền bảng theo từng hàng `i` từ 1 đến `n`, trong mỗi hàng cho `j` từ 1 đến `m`. Đáp án ở `dp[n][m]`.',
            'Truy vết: đứng ở ô `(n, m)`, nếu hai ký tự bằng nhau thì lấy ký tự đó và đi chéo lên; nếu không thì đi về ô bên cạnh có giá trị bằng ô hiện tại. Đảo ngược xâu thu được.',
            'Tiết kiệm bộ nhớ: hàng `i` chỉ cần hàng `i-1`, nên giữ **hai hàng** là đủ khi chỉ cần độ dài (không truy vết được).',
          ],
        },
        {
          type: 'table',
          headers: ['LCS', '(rỗng)', 'A', 'B', 'C', 'D'],
          rows: [
            ['(rỗng)', '0', '0', '0', '0', '0'],
            ['A', '0', '**1**', '1', '1', '1'],
            ['C', '0', '1', '1', '**2**', '2'],
            ['B', '0', '1', '**2**', '2', '2'],
            ['D', '0', '1', '2', '2', '**3**'],
          ],
        },
        {
          type: 'p',
          text: 'Bảng trên chạy tay với `a = "ACBD"` (hàng) và `b = "ABCD"` (cột). Ô in đậm là chỗ hai ký tự bằng nhau. Với cùng cặp xâu, khoảng cách sửa xâu bằng 2 (thay C thành B và B thành C).',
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
          text: 'Đánh chỉ số từ 1 cho tiện: so sánh `a[i-1]` với `b[j-1]` khi xâu lưu từ 0, hàng 0 và cột 0 là trường hợp xâu rỗng. Với `n, m` cỡ 5000 trở lên, bảng `int` đầy đủ tốn khoảng 100 MB, hãy dùng hai hàng.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Nhầm **xâu con** (lấy rời rạc) với **đoạn con** (liên tiếp): bài đoạn con chung dài nhất có công thức khác, khi khác nhau thì gán 0. Khi sửa xâu, đừng quên khởi tạo hàng 0 và cột 0 khác 0.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'LCS có truy vết và khoảng cách sửa xâu dùng hai hàng',
      source: `// Input: hai xâu a, b (độ dài không quá 3000, không chứa dấu cách)
// Output: độ dài LCS, một LCS, khoảng cách sửa xâu
#include <bits/stdc++.h>
using namespace std;

int dp[3005][3005];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string a, b;
    cin >> a >> b;
    int n = a.size(), m = b.size();

    // LCS: bảng đầy đủ để truy vết
    for (int i = 1; i <= n; i++)
        for (int j = 1; j <= m; j++) {
            if (a[i - 1] == b[j - 1]) dp[i][j] = dp[i - 1][j - 1] + 1;
            else dp[i][j] = max(dp[i - 1][j], dp[i][j - 1]);
        }

    string lcs;
    int i = n, j = m;
    while (i > 0 && j > 0) {
        if (a[i - 1] == b[j - 1]) { lcs += a[i - 1]; i--; j--; }
        else if (dp[i - 1][j] == dp[i][j]) i--;   // bỏ ký tự cuối của a
        else j--;                                // bỏ ký tự cuối của b
    }
    reverse(lcs.begin(), lcs.end());

    // Sửa xâu: chỉ giữ hàng trước (prv) và hàng hiện tại (cur)
    vector<int> prv(m + 1), cur(m + 1);
    for (int c = 0; c <= m; c++) prv[c] = c;      // thêm c ký tự
    for (int r = 1; r <= n; r++) {
        cur[0] = r;                               // xóa r ký tự
        for (int c = 1; c <= m; c++) {
            if (a[r - 1] == b[c - 1]) cur[c] = prv[c - 1];
            else cur[c] = 1 + min({prv[c], cur[c - 1], prv[c - 1]});
        }
        swap(prv, cur);
    }

    cout << dp[n][m] << "\\n" << lcs << "\\n" << prv[m] << "\\n";
    return 0;
}`,
      explain:
        'Cả hai bảng đều tốn thời gian `O(n * m)`. LCS cần bảng đầy đủ `O(n * m)` để truy vết, còn khoảng cách sửa xâu chỉ cần `O(m)` bộ nhớ nhờ hai hàng; sau vòng lặp, hàng cuối nằm trong `prv` vì đã `swap`.',
    },
  ],
};

export default content;
