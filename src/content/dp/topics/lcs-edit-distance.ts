import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'lcs-edit-distance',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Xâu con chung dài nhất** (LCS) của hai xâu $a$ và $b$ là xâu dài nhất lấy ra được từ cả hai bằng cách xóa bớt ký tự. Các ký tự còn lại giữ nguyên thứ tự. Ví dụ `a = "ACBD"` và `b = "ABCD"` có LCS dài 3, chẳng hạn `"ABD"`.',
        },
        {
          type: 'p',
          text: 'Gọi $\\mathit{dp}[i][j]$ là đáp án khi chỉ xét $i$ ký tự đầu của $a$ và $j$ ký tự đầu của $b$. Ta chỉ cần nhìn ký tự cuối của hai phần đầu này. Nếu chúng bằng nhau thì ghép được thêm 1 ký tự. Nếu khác nhau thì bỏ ký tự cuối của một trong hai xâu.',
        },
        {
          type: 'p',
          text: '**Khoảng cách sửa xâu** (edit distance) là số phép ít nhất để biến $a$ thành $b$, mỗi phép thêm, xóa hoặc thay một ký tự. Bảng cũng có dạng $\\mathit{dp}[i][j]$, chỉ khác công thức.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'p',
          text: 'Đánh số ký tự của hai xâu từ 1. Với LCS, hàng 0 và cột 0 bằng 0. Khi $a[i] = b[j]$ thì $\\mathit{dp}[i][j] = \\mathit{dp}[i-1][j-1] + 1$, còn khi $a[i] \\ne b[j]$:',
        },
        {
          type: 'math',
          tex: '\\mathit{dp}[i][j] = \\max(\\mathit{dp}[i-1][j], \\mathit{dp}[i][j-1])',
          caption: 'LCS khi hai ký tự cuối khác nhau',
        },
        {
          type: 'p',
          text: 'Với khoảng cách sửa xâu, $\\mathit{dp}[i][0] = i$ vì phải xóa hết, $\\mathit{dp}[0][j] = j$ vì phải thêm hết. Khi $a[i] = b[j]$ thì $\\mathit{dp}[i][j] = \\mathit{dp}[i-1][j-1]$, còn khi $a[i] \\ne b[j]$:',
        },
        {
          type: 'math',
          tex: '\\begin{aligned} \\mathit{dp}[i][j] = 1 + \\min\\bigl(&\\mathit{dp}[i-1][j], \\mathit{dp}[i][j-1],\\\\ &\\mathit{dp}[i-1][j-1]\\bigr) \\end{aligned}',
          caption: 'Sửa xâu khi hai ký tự cuối khác nhau',
        },
        {
          type: 'p',
          text: 'Ba ô trong $\\min$ lần lượt ứng với xóa, thêm và thay một ký tự.',
        },
        {
          type: 'steps',
          items: [
            'Với $n$, $m$ là độ dài của $a$, $b$, điền bảng theo từng hàng $i$ từ 1 đến $n$, trong mỗi hàng cho $j$ từ 1 đến $m$. Đáp án nằm ở $\\mathit{dp}[n][m]$.',
            'Truy vết LCS: bắt đầu ở ô $(n, m)$. Nếu hai ký tự bằng nhau thì lấy ký tự đó và đi chéo lên. Nếu không thì đi sang ô bên cạnh có giá trị bằng ô hiện tại. Cuối cùng đảo ngược xâu thu được.',
            'Tiết kiệm bộ nhớ: hàng $i$ chỉ cần hàng $i - 1$, nên giữ hai hàng là đủ khi chỉ cần độ dài. Cách này không truy vết được.',
          ],
        },
        {
          type: 'table',
          headers: ['LCS', '(rỗng)', '`A`', '`B`', '`C`', '`D`'],
          rows: [
            ['(rỗng)', '0', '0', '0', '0', '0'],
            ['`A`', '0', '**1**', '1', '1', '1'],
            ['`C`', '0', '1', '1', '**2**', '2'],
            ['`B`', '0', '1', '**2**', '2', '2'],
            ['`D`', '0', '1', '2', '2', '**3**'],
          ],
        },
        {
          type: 'p',
          text: 'Bảng trên chạy tay với `a = "ACBD"` (hàng) và `b = "ABCD"` (cột). Ô in đậm là chỗ hai ký tự bằng nhau. Với cùng cặp xâu, khoảng cách sửa xâu bằng 2, gồm thay `\'C\'` thành `\'B\'` và thay `\'B\'` thành `\'C\'`.',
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
          text: 'Khi xâu lưu từ chỉ số 0, so sánh `a[i-1]` với `b[j-1]` để bảng vẫn đánh số từ 1. Hàng 0 và cột 0 ứng với xâu rỗng. Với $n$, $m$ cỡ 5000 trở lên, bảng `int` đầy đủ tốn khoảng 100 MB, nên dùng hai hàng.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Nhầm xâu con (lấy rời rạc) với đoạn con (liên tiếp) là lỗi hay gặp. Bài đoạn con chung dài nhất có công thức khác, khi hai ký tự khác nhau thì gán 0. Ở bài sửa xâu, nhớ khởi tạo hàng 0 và cột 0 khác 0.',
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
        'Cả hai bảng đều chạy trong $O(n m)$ thời gian. LCS cần bảng đầy đủ $O(n m)$ để truy vết. Khoảng cách sửa xâu chỉ cần $O(m)$ bộ nhớ nhờ giữ hai hàng. Sau vòng lặp, hàng cuối nằm trong `prv` vì đã `swap`.',
    },
  ],
};

export default content;
