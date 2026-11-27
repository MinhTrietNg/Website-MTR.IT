import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'knapsack',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Có $n$ đồ vật, vật thứ $i$ nặng $w[i]$ và có giá trị $v[i]$. Cái túi chỉ chịu được tổng khối lượng $W$. Cần chọn một số vật để tổng giá trị lớn nhất.',
        },
        {
          type: 'list',
          items: [
            '**Cái túi 0/1**: mỗi vật lấy hoặc không lấy, tối đa một lần.',
            '**Cái túi không giới hạn**: mỗi vật lấy bao nhiêu lần cũng được.',
            '**Tổng con (subset sum)**: hỏi có chọn được vài số có tổng đúng bằng $S$ hay không. Bài này là cái túi 0/1 với mảng kiểu đúng/sai.',
          ],
        },
        {
          type: 'p',
          text: 'Gọi $\\mathit{dp}[i][c]$ là giá trị lớn nhất khi chỉ xét $i$ vật đầu và sức chứa $c$. Khi $c < w[i]$ thì $\\mathit{dp}[i][c] = \\mathit{dp}[i-1][c]$. Khi $c \\ge w[i]$:',
        },
        {
          type: 'math',
          tex: '\\begin{aligned} \\mathit{dp}[i][c] = \\max\\bigl(&\\mathit{dp}[i-1][c],\\\\ &\\mathit{dp}[i-1][c-w[i]] + v[i]\\bigr) \\end{aligned}',
          caption: 'Truy hồi cái túi 0/1',
        },
        {
          type: 'p',
          text: 'Số thứ nhất trong $\\max$ ứng với việc bỏ vật $i$. Số thứ hai ứng với việc lấy vật $i$, khi đó sức chứa còn lại $c - w[i]$ dành cho $i - 1$ vật đầu.',
        },
        {
          type: 'p',
          text: 'Hàng $i$ chỉ đọc hàng $i - 1$, nên có thể bỏ chỉ số $i$ và giữ một mảng $\\mathit{dp}[c]$. Với vật nặng $w$ và có giá trị $v$, chương trình chạy `dp[c] = max(dp[c], dp[c - w] + v)` cho từng $c$. Bỏ vật thì $\\mathit{dp}[c]$ giữ nguyên, lấy vật thì được $\\mathit{dp}[c - w] + v$.',
        },
        {
          type: 'p',
          text: 'Ví dụ nhỏ: $W = 6$, hai vật (nặng 3, giá trị 5) và (nặng 4, giá trị 6). Bản 0/1 được 6, vì không lấy được cả hai khi $3 + 4 > 6$. Bản không giới hạn được 10 bằng cách lấy vật đầu hai lần.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Khởi tạo $\\mathit{dp}[c] = 0$ với mọi $c$ từ 0 đến $W$.',
            'Bản 0/1: với từng vật, cho $c$ chạy ngược từ $W$ xuống $w$ và gán `dp[c] = max(dp[c], dp[c - w] + v)`. Khi chạy ngược, $\\mathit{dp}[c - w]$ vẫn là giá trị chưa dùng vật này, nên mỗi vật được lấy tối đa một lần.',
            'Bản không giới hạn: cho $c$ chạy xuôi từ $w$ lên $W$. Khi đó $\\mathit{dp}[c - w]$ có thể đã dùng vật này, nên vật được lấy nhiều lần.',
            'Truy vết bản 0/1: gán `take[i][c] = 1` khi vật $i$ làm $\\mathit{dp}[c]$ tăng. Cuối cùng bắt đầu từ $c = W$ và xét $i$ từ $n$ về 1. Gặp $\\mathit{take}[i][c] = 1$ thì chọn vật $i$ và giảm $c$ đi $w[i]$.',
          ],
        },
        {
          type: 'table',
          headers: ['Sau khi xét', '$c = 0$', '1', '2', '3', '4', '5', '6', '7'],
          rows: [
            ['Ban đầu', '0', '0', '0', '0', '0', '0', '0', '0'],
            ['Vật 1 ($w = 1$, $v = 1$)', '0', '1', '1', '1', '1', '1', '1', '1'],
            ['Vật 2 ($w = 3$, $v = 4$)', '0', '1', '1', '4', '5', '5', '5', '5'],
            ['Vật 3 ($w = 4$, $v = 5$)', '0', '1', '1', '4', '5', '6', '6', '9'],
            ['Vật 4 ($w = 5$, $v = 7$)', '0', '1', '1', '4', '5', '7', '8', '**9**'],
          ],
        },
        {
          type: 'p',
          text: 'Bảng trên chạy tay bản 0/1 với $W = 7$. Đáp án là 9, gồm vật 2 và vật 3 với tổng khối lượng $3 + 4 = 7$.',
        },
        {
          type: 'callout',
          tone: 'info',
          title: 'Mở rộng (THPT)',
          text: 'Khi $W$ tới $10^9$ nhưng tổng giá trị chỉ tới $10^5$, ta đổi vai khối lượng và giá trị. Gọi $f[t]$ là khối lượng nhỏ nhất để đạt đúng giá trị $t$; đáp án là $t$ lớn nhất có $f[t] \\le W$. Khi mỗi vật có $k$ cái, tách thành các gói $1, 2, 4, \\dots$ cộng một gói phần dư, ví dụ $k = 10$ thành bốn gói 1, 2, 4 và 3. Làm cái túi 0/1 trên các gói thì số vật chỉ còn khoảng $n \\log k$, vì mỗi vật tách thành khoảng $\\log k$ gói (cơ số 2): $k = 1000$ chỉ cho 10 gói.',
        },
      ],
    },
    {
      heading: 'Đọc mô phỏng',
      blocks: [
        {
          type: 'p',
          text: 'Tab Mô phỏng dùng đúng bộ vật ở bảng trên: $W = 7$, khối lượng 1, 3, 4, 5 và giá trị 1, 4, 5, 7. Mô phỏng lưu bảng hai chiều `dp[i][w]`, trong đó chỉ số thứ hai là sức chứa chứ không phải khối lượng vật. Mỗi hàng `dp[i]` của mô phỏng trùng với hàng Vật $i$ của bảng trên.',
        },
        {
          type: 'table',
          headers: ['Lý thuyết', 'Mô phỏng', 'Ý nghĩa'],
          rows: [
            ['`c`', '`w`', 'sức chứa đang xét; trong mô phỏng, `w` không phải khối lượng vật'],
            ['`w[i]`, `v[i]`', '`wt[i]`, `val[i]`', 'khối lượng và giá trị của vật $i$'],
            ['`dp[c]` trước khi xét vật $i$', '`dp[i - 1][w]`', 'kết quả khi chưa dùng vật $i$'],
            ['`dp[c]` sau khi xét vật $i$', '`dp[i][w]`', 'kết quả khi được dùng thêm vật $i$'],
            ['`take[i][c]`', '`dp[i][w] != dp[i - 1][w]`', 'cách nhận ra vật $i$ được chọn khi truy vết'],
          ],
        },
        {
          type: 'p',
          text: 'Bản một chiều là bản hai chiều được ghi đè lên cùng một mảng. Ô `dp[i][w]` chỉ đọc hai ô của hàng trên: ô cùng cột và ô `dp[i - 1][w - wt[i]]` nằm bên trái. Vì vậy khi dùng một mảng, $c$ phải chạy ngược để ô bên trái vẫn giữ giá trị của hàng cũ. Nếu chạy xuôi, ô bên trái đã có giá trị mới dùng vật $i$, nên một vật bị lấy nhiều lần như bản không giới hạn.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo',
          text: 'Cần nhớ: bản 0/1 cho $c$ chạy ngược, bản không giới hạn cho $c$ chạy xuôi. Tổng con dùng `bitset<N>` và câu lệnh `b |= b << w` cho mỗi số, nhanh hơn mảng `bool` khoảng 64 lần.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Chạy xuôi trong bài 0/1 làm một vật bị lấy nhiều lần, và ví dụ nhỏ có thể không phát hiện ra. Trước khi code, tính $n W$: khoảng $10^8$ phép tính vẫn chạy kịp trong 1 giây. Khi $W = 10^9$ thì phải đổi vai như ở mục mở rộng.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Cái túi 0/1 có truy vết và cái túi không giới hạn',
      source: `// Input: n W, sau đó n dòng "w v"
// Output: dòng 1 giá trị lớn nhất (0/1); dòng 2 chỉ số các vật được chọn;
//         dòng 3 giá trị lớn nhất khi mỗi vật lấy không giới hạn
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, W;
    cin >> n >> W;
    vector<int> w(n + 1);
    vector<long long> v(n + 1);
    for (int i = 1; i <= n; i++) cin >> w[i] >> v[i];

    // 0/1: c chạy ngược để mỗi vật chỉ dùng một lần
    vector<long long> dp(W + 1, 0);
    vector<vector<char>> take(n + 1, vector<char>(W + 1, 0));
    for (int i = 1; i <= n; i++)
        for (int c = W; c >= w[i]; c--)
            if (dp[c - w[i]] + v[i] > dp[c]) {
                dp[c] = dp[c - w[i]] + v[i];
                take[i][c] = 1;   // vật i làm dp[c] tốt lên
            }

    // Truy vết từ vật n về vật 1
    vector<int> chosen;
    int c = W;
    for (int i = n; i >= 1; i--)
        if (take[i][c]) { chosen.push_back(i); c -= w[i]; }
    reverse(chosen.begin(), chosen.end());

    // Không giới hạn: c chạy xuôi
    vector<long long> un(W + 1, 0);
    for (int i = 1; i <= n; i++)
        for (int c2 = w[i]; c2 <= W; c2++)
            un[c2] = max(un[c2], un[c2 - w[i]] + v[i]);

    cout << dp[W] << "\\n";
    for (int x : chosen) cout << x << ' ';
    cout << "\\n" << un[W] << "\\n";
    return 0;
}`,
      explain:
        'Cả hai bản chạy trong $O(n W)$ thời gian. Mảng `dp` chỉ cần $O(W)$ bộ nhớ, riêng bảng `take` để truy vết tốn $n W$ byte. Hai bản chỉ khác nhau ở chiều chạy của $c$: ngược cho 0/1, xuôi cho không giới hạn.',
    },
  ],
};

export default content;
