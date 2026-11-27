import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'bit-manipulation',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Máy tính lưu số ở dạng nhị phân: `13 = 1101` (đọc từ phải sang: bit 0 = 1, bit 1 = 0, bit 2 = 1, bit 3 = 1). Mỗi bit chỉ là `0` hoặc `1`, giống một công tắc tắt/bật.',
        },
        {
          type: 'p',
          text: 'Vì thế một số nguyên có thể biểu diễn **một tập con**: bit `i` bật nghĩa là phần tử thứ `i` được chọn. Với 3 phần tử `{a0, a1, a2}`, số `5 = 101` là tập `{a0, a2}`. Duyệt `mask` từ `0` tới `2^n - 1` là đi qua **mọi tập con**, không cần viết đệ quy quay lui.',
        },
        {
          type: 'p',
          text: 'Ví dụ: `a = 1 2 3`, đếm tập con có tổng bằng `3`. Duyệt 8 mask: `011` cho `{1, 2}` tổng 3, `100` cho `{3}` tổng 3. Có **2** tập con.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'table',
          headers: ['Toán tử / thao tác', 'Ý nghĩa', 'Ví dụ'],
          rows: [
            ['`a & b`, `a | b`, `a ^ b`', 'AND, OR, XOR từng bit', '`6 & 3 = 2`, `6 | 3 = 7`, `6 ^ 3 = 5`'],
            ['`~a`, `a << k`, `a >> k`', 'đảo bit, dịch trái (nhân `2^k`), dịch phải (chia `2^k`)', '`1 << 4 = 16`, `13 >> 1 = 6`'],
            ['`(x >> i) & 1`', 'kiểm tra bit `i`', '`(13 >> 2) & 1 = 1`'],
            ['`x | (1 << i)`', 'bật bit `i`', '`8 | (1 << 1) = 10`'],
            ['`x & ~(1 << i)`', 'tắt bit `i`', '`13 & ~(1 << 0) = 12`'],
            ['`x ^ (1 << i)`', 'đảo bit `i`', '`13 ^ (1 << 1) = 15`'],
            ['`__builtin_popcount(x)`', 'đếm số bit 1 (`long long` dùng `__builtin_popcountll`)', '`__builtin_popcount(13) = 3`'],
          ],
        },
        {
          type: 'p',
          text: 'Tính chất XOR hay dùng: `x ^ x = 0`, `x ^ 0 = x`, đổi thứ tự hay nhóm lại đều không đổi kết quả. Vì vậy XOR mọi số trong dãy mà mỗi số xuất hiện hai lần, trừ một số, sẽ ra đúng số lẻ loi đó.',
        },
        {
          type: 'steps',
          items: [
            'Duyệt mọi tập con của `n` phần tử: `for (int mask = 0; mask < (1 << n); mask++)`.',
            'Với mỗi `mask`, duyệt `i` từ `0` tới `n - 1`; nếu `(mask >> i) & 1` thì phần tử `i` thuộc tập con.',
            'Tổng chi phí `O(n · 2^n)`: dùng được khi `n ≤ 20` (khoảng 20 triệu phép tính).',
            'Duyệt mọi tập con **của một mask** `m`: `for (int s = m; s > 0; s = (s - 1) & m)`, cuối cùng xét thêm `s = 0` nếu cần.',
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
          title: 'Khi nào dùng bitmask',
          text: 'Thấy `n ≤ 20` và cần thử mọi cách chọn thì nghĩ ngay tới duyệt mask. Code ngắn hơn quay lui và dễ kiểm tra. Duyệt tập con của mọi mask có tổng chi phí `O(3^n)`, dùng được khi `n` khoảng 15–16.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Toán tử `&`, `|`, `^` có **độ ưu tiên thấp hơn** `==`: viết `x & 1 == 0` bị hiểu là `x & (1 == 0)`. Luôn thêm ngoặc. Với `i ≥ 31` phải viết `1LL << i`, nếu không bị tràn.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đếm số tập con có tổng bằng S bằng cách duyệt mask',
      source: `// Input: n S (n <= 20), dòng sau n số a[0..n-1]
// Output: số tập con (kể cả tập rỗng) có tổng đúng bằng S
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long S;
    cin >> n >> S;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;

    int cnt = 0;
    for (int mask = 0; mask < (1 << n); mask++) { // mỗi mask là một tập con
        long long sum = 0;
        for (int i = 0; i < n; i++)
            if ((mask >> i) & 1) sum += a[i]; // bit i bật: chọn a[i]
        if (sum == S) cnt++;
    }
    cout << cnt << "\\n";
    return 0;
}
`,
      explain:
        'Có `2^n` mask, mỗi mask tốn `O(n)` để tính tổng nên độ phức tạp `O(n · 2^n)`, chạy tốt với `n ≤ 20`. Chú ý ngoặc quanh `(mask >> i) & 1`.',
    },
  ],
};

export default content;
