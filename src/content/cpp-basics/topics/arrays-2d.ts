import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'arrays-2d',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: '**Mảng hai chiều** là một bảng có hàng và cột. Muốn chỉ ra một ô, em cần biết ô đó ở hàng mấy, cột mấy. Khai báo `int a[100][100];` tạo bảng 100 hàng, 100 cột; ô ở hàng `i`, cột `j` là `a[i][j]`.',
        },
        {
          type: 'p',
          text: 'Đề thi hay cho **lưới ký tự**, ví dụ bản đồ `n` dòng, mỗi dòng `m` ký tự, trong đó `\'.\'` là ô trống và `\'#\'` là tường. Cách tiện nhất là đọc mỗi dòng thành một `string`. Khi đó `g[i][j]` là ký tự ở hàng `i`, cột `j`, cả hai chỉ số đều tính từ 0.',
        },
        {
          type: 'p',
          text: 'Để xét các ô kề cạnh một ô, dùng hai mảng hướng `dx = {-1, 1, 0, 0}` và `dy = {0, 0, -1, 1}`, ứng với lên, xuống, trái, phải. Ô kề thứ `d` của ô `(i, j)` là ô `(i + dx[d], j + dy[d])`. Trước khi dùng, nhớ kiểm tra ô đó còn nằm trong bảng.',
        },
      ],
    },
    {
      heading: 'Cú pháp và ví dụ',
      blocks: [
        {
          type: 'p',
          text: 'Bảng dưới xét bảng $n \\times m$, tức $n$ hàng và $m$ cột, với chỉ số tính từ 0.',
        },
        {
          type: 'table',
          headers: ['Việc cần làm', 'Cách viết', 'Ghi chú'],
          rows: [
            ['Duyệt theo hàng', 'Vòng ngoài `i`, vòng trong `j`', 'Đọc và in bảng theo thứ tự này'],
            ['Duyệt theo cột', 'Vòng ngoài `j`, vòng trong `i`', 'Ví dụ tính tổng từng cột'],
            ['Đường chéo chính', 'Các ô có `i == j`', 'Chỉ có ở bảng vuông $n \\times n$'],
            ['Đường chéo phụ', 'Các ô có `i + j == n - 1`', 'Chỉ có ở bảng vuông $n \\times n$'],
            ['Chuyển vị', '`b[j][i] = a[i][j]`', 'Bảng mới có $m$ hàng, $n$ cột'],
            ['Xoay 90 độ theo chiều kim đồng hồ', '`b[j][n - 1 - i] = a[i][j]`', 'Bảng mới có $m$ hàng, $n$ cột'],
            ['Kiểm tra ô còn trong bảng', '`0 <= x && x < n && 0 <= y && y < m`', 'Luôn làm trước khi truy cập ô kề'],
          ],
        },
        {
          type: 'p',
          text: 'Ví dụ bảng $2 \\times 3$ có hai hàng `1 2 3` và `4 5 6`. Chuyển vị được ba hàng `1 4`, `2 5`, `3 6`. Xoay phải 90 độ được ba hàng `4 1`, `5 2`, `6 3`, tức hàng cuối cũ trở thành cột đầu mới.',
        },
      ],
    },
    {
      heading: 'Lỗi hay gặp',
      blocks: [
        {
          type: 'callout',
          tone: 'warn',
          title: 'Ra ngoài bảng, nhầm hàng với cột',
          text: 'Khi xét ô kề của một ô ở mép bảng, dễ truy cập nhầm `g[-1][j]` hoặc `g[i][m]`, nên luôn kiểm tra biên trước. Với bảng không vuông, tức `n` khác `m`, vòng lặp hàng chạy tới `n` còn vòng lặp cột chạy tới `m`. Viết nhầm hai giới hạn này là lỗi hay gặp.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo',
          text: 'Khai báo `dx`, `dy` một lần ở đầu chương trình, rồi dùng vòng `for (int d = 0; d < 4; d++)` thay cho bốn khối `if` gần giống nhau. Cần 8 hướng, kể cả hướng chéo, thì chỉ việc thêm 4 cặp số vào hai mảng.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đếm tường kề mỗi ô và xoay bảng 90 độ',
      source: `// Input: n m (1 <= n, m <= 1000), tiếp theo n dòng, mỗi dòng m ký tự '.' hoặc '#'
// Output: bảng số tường kề (4 hướng) của mỗi ô '.', rồi bảng gốc xoay phải 90 độ
#include <bits/stdc++.h>
using namespace std;

int dx[4] = {-1, 1, 0, 0};   // lên, xuống, trái, phải
int dy[4] = {0, 0, -1, 1};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    vector<string> g(n);
    for (int i = 0; i < n; i++) cin >> g[i];

    // 1) Với mỗi ô trống, đếm số ô '#' kề cạnh
    for (int i = 0; i < n; i++) {
        string row = g[i];
        for (int j = 0; j < m; j++) {
            if (g[i][j] == '#') continue;
            int c = 0;
            for (int d = 0; d < 4; d++) {
                int x = i + dx[d], y = j + dy[d];
                if (x < 0 || x >= n || y < 0 || y >= m) continue; // ra ngoài bảng
                if (g[x][y] == '#') c++;
            }
            row[j] = char('0' + c);
        }
        cout << row << "\\n";
    }

    // 2) Xoay phải 90 độ: bảng mới m hàng, n cột
    vector<string> r(m, string(n, ' '));
    for (int i = 0; i < n; i++)
        for (int j = 0; j < m; j++)
            r[j][n - 1 - i] = g[i][j];  // hàng i cũ thành cột n-1-i mới
    for (int j = 0; j < m; j++) cout << r[j] << "\\n";
    return 0;
}
`,
      explain:
        'Mỗi ô chỉ xét 4 ô kề nên phần đếm tường chạy trong $O(n m)$, nghĩa là số bước tỉ lệ với số ô của bảng $n \\times m$. Xoay bảng cũng mất $O(n m)$. Nhớ kiểm tra biên trước khi đọc ô kề, và nhớ bảng sau khi xoay có kích thước $m \\times n$.',
    },
  ],
};

export default content;
