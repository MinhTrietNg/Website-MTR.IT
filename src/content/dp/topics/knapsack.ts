import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'knapsack',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Có `n` đồ vật, vật thứ `i` nặng `w[i]` và có giá trị `v[i]`. Cái túi chỉ chịu được tổng khối lượng `W`. Chọn đồ để **tổng giá trị lớn nhất**.',
        },
        {
          type: 'list',
          items: [
            '**Cái túi 0/1**: mỗi vật lấy hoặc không lấy, tối đa một lần.',
            '**Cái túi không giới hạn**: mỗi vật lấy bao nhiêu lần cũng được.',
            '**Tổng con (subset sum)**: hỏi có chọn được vài số có tổng đúng bằng `S` không. Đây là cái túi 0/1 với mảng kiểu đúng/sai.',
          ],
        },
        {
          type: 'p',
          text: 'Trạng thái: `dp[c]` = giá trị lớn nhất khi tổng khối lượng không quá `c`. Xét từng vật: hoặc bỏ nó (`dp[c]` giữ nguyên), hoặc lấy nó (`dp[c - w] + v`).',
        },
        {
          type: 'p',
          text: 'Ví dụ nhỏ: `W = 6`, hai vật (nặng 3, giá 5) và (nặng 4, giá 6). Bản 0/1 được **6** (không lấy được cả hai vì 3 + 4 > 6). Bản không giới hạn được **10** (lấy vật đầu hai lần).',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Khởi tạo `dp[c] = 0` với mọi `c` từ 0 tới `W`.',
            '**0/1**: với từng vật, cho `c` chạy **ngược** từ `W` xuống `w`: `dp[c] = max(dp[c], dp[c - w] + v)`. Chạy ngược thì `dp[c - w]` vẫn là giá trị **chưa có** vật này, nên vật chỉ được lấy một lần.',
            '**Không giới hạn**: cho `c` chạy **xuôi** từ `w` lên `W`. Khi đó `dp[c - w]` có thể **đã chứa** vật này, nên vật được lấy nhiều lần.',
            '**Truy vết (0/1)**: lưu `take[i][c] = true` khi vật `i` làm `dp[c]` tăng. Cuối cùng đi từ `c = W`, xét vật `i` từ `n` về 1: nếu `take[i][c]` thì chọn vật `i` và giảm `c` đi `w[i]`.',
          ],
        },
        {
          type: 'table',
          headers: ['Sau khi xét', 'c=0', '1', '2', '3', '4', '5', '6', '7'],
          rows: [
            ['Ban đầu', '0', '0', '0', '0', '0', '0', '0', '0'],
            ['Vật 1 (w=1, v=1)', '0', '1', '1', '1', '1', '1', '1', '1'],
            ['Vật 2 (w=3, v=4)', '0', '1', '1', '4', '5', '5', '5', '5'],
            ['Vật 3 (w=4, v=5)', '0', '1', '1', '4', '5', '6', '6', '9'],
            ['Vật 4 (w=5, v=7)', '0', '1', '1', '4', '5', '7', '8', '**9**'],
          ],
        },
        {
          type: 'p',
          text: 'Bảng trên chạy tay bản 0/1 với `W = 7`. Đáp án 9 = vật 2 + vật 3 (nặng 3 + 4 = 7).',
        },
        {
          type: 'callout',
          tone: 'info',
          title: 'Mở rộng (THPT)',
          text: '**Khối lượng lớn, giá trị nhỏ** (ví dụ `W` tới `10^9`, tổng giá trị ≤ `10^5`): đổi vai, đặt `f[t]` = khối lượng nhỏ nhất để đạt đúng giá trị `t`; đáp án là `t` lớn nhất có `f[t] ≤ W`. **Mỗi vật có `k` cái**: tách thành các gói 1, 2, 4, …, phần dư (ví dụ `k = 10` thành 1, 2, 4, 3), rồi làm cái túi 0/1 trên các gói. Số vật chỉ còn khoảng `n·log k`.',
        },
      ],
    },
    {
      heading: 'Đọc mô phỏng',
      blocks: [
        {
          type: 'p',
          text: 'Tab Mô phỏng dùng đúng bộ vật ở bảng trên (`W = 7`, vật nặng 1, 3, 4, 5 với giá trị 1, 4, 5, 7) nhưng viết ở dạng **hai chiều** `dp[i][w]` = giá trị lớn nhất khi chỉ dùng `i` vật đầu và sức chứa `w`. Mỗi hàng `dp[i]` của mô phỏng chính là một hàng "Sau khi xét vật i" của bảng trên.',
        },
        {
          type: 'table',
          headers: ['Lý thuyết (một chiều)', 'Mô phỏng (hai chiều)', 'Ý nghĩa'],
          rows: [
            ['`c`', '`w`', 'sức chứa đang xét (trong mô phỏng `w` **không** phải khối lượng vật)'],
            ['`w[i]`, `v[i]`', '`wt[i]`, `val[i]`', 'khối lượng và giá trị của vật `i`'],
            ['`dp[c]` trước khi xét vật `i`', '`dp[i - 1][w]`', 'kết quả khi chưa dùng vật `i`'],
            ['`dp[c]` sau khi xét vật `i`', '`dp[i][w]`', 'kết quả khi được dùng thêm vật `i`'],
            ['`take[i][c]`', '`dp[i][w] != dp[i - 1][w]`', 'cách nhận biết vật `i` được chọn khi truy vết'],
          ],
        },
        {
          type: 'p',
          text: 'Bản một chiều chỉ là bản hai chiều được **ghi đè lên cùng một mảng**. Vì `dp[i][w]` chỉ đọc hàng trên tại cột `w` và cột `w - wt[i]` (bên trái), nên khi dùng một mảng ta phải cho `c` chạy **ngược**: ô bên trái lúc đó vẫn là giá trị của hàng cũ. Nếu chạy xuôi, ô bên trái đã bị ghi giá trị mới (đã dùng vật `i`), nên vật bị lấy nhiều lần: đó đúng là bản không giới hạn.',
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
          text: 'Câu thần chú: **0/1 chạy ngược, không giới hạn chạy xuôi**. Tổng con dùng `bitset<N>`: `b |= b << w` cho mỗi số, nhanh hơn khoảng 64 lần so với mảng `bool`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Chạy xuôi trong bài 0/1 là lỗi rất hay gặp: một vật bị lấy nhiều lần mà ví dụ nhỏ có thể không phát hiện. Kiểm tra `n·W` trước khi code: khoảng `10^8` phép tính còn chạy kịp, `W = 10^9` thì phải đổi vai trò như mục mở rộng.',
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
        'Cả hai bản chạy O(n·W) thời gian; mảng dp chỉ O(W), riêng bảng take để truy vết tốn n·W byte. Điểm mấu chốt là chiều chạy của c: ngược cho 0/1, xuôi cho không giới hạn.',
    },
  ],
};

export default content;
