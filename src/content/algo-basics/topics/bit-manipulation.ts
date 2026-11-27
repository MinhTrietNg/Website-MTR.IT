import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'bit-manipulation',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Máy tính lưu số nguyên ở dạng nhị phân. Ví dụ $13 = 1101_2$, trong đó số 2 nhỏ ở dưới cho biết số được viết trong hệ nhị phân. Đọc từ phải sang trái: bit 0 bằng 1, bit 1 bằng 0, bit 2 bằng 1, bit 3 bằng 1. Mỗi bit chỉ là 0 hoặc 1, giống một công tắc tắt hoặc bật.',
        },
        {
          type: 'p',
          text: 'Vì thế một số nguyên có thể biểu diễn một tập con: bit $i$ bật nghĩa là phần tử thứ $i$ được chọn. Với ba phần tử $a[0], a[1], a[2]$, số $5 = 101_2$ ứng với tập $\\{a[0], a[2]\\}$. Số dùng theo cách này gọi là **mask**. Cho mask chạy từ 0 đến $2^n - 1$ là đi qua mọi tập con của $n$ phần tử, không cần viết đệ quy quay lui.',
        },
        {
          type: 'p',
          text: 'Ví dụ với dãy $a$ gồm 1, 2, 3, đếm số tập con có tổng bằng 3. Duyệt 8 mask thì thấy mask $011_2$ ứng với tập $\\{1, 2\\}$ và mask $100_2$ ứng với tập $\\{3\\}$, cả hai đều có tổng 3. Vậy có 2 tập con.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'table',
          headers: ['Toán tử, thao tác', 'Ý nghĩa', 'Ví dụ'],
          rows: [
            ['`a & b`, `a | b`, `a ^ b`', 'AND, OR, XOR từng bit', '`6 & 3 = 2`, `6 | 3 = 7`, `6 ^ 3 = 5`'],
            ['`~a`, `a << k`, `a >> k`', 'Đảo bit, dịch trái (nhân với $2^k$), dịch phải (chia cho $2^k$)', '`1 << 4 = 16`, `13 >> 1 = 6`'],
            ['`(x >> i) & 1`', 'Kiểm tra bit $i$', '`(13 >> 2) & 1 = 1`'],
            ['`x | (1 << i)`', 'Bật bit $i$', '`8 | (1 << 1) = 10`'],
            ['`x & ~(1 << i)`', 'Tắt bit $i$', '`13 & ~(1 << 0) = 12`'],
            ['`x ^ (1 << i)`', 'Đảo bit $i$', '`13 ^ (1 << 1) = 15`'],
            ['`__builtin_popcount(x)`', 'Đếm số bit 1 (với `long long` dùng `__builtin_popcountll`)', '`__builtin_popcount(13) = 3`'],
          ],
        },
        {
          type: 'p',
          text: 'Trong toán, phép XOR ký hiệu là $\\oplus$; trong C++ viết `^`. Tính chất hay dùng: $x \\oplus x = 0$ và $x \\oplus 0 = x$; đổi thứ tự hay nhóm lại các số đều không đổi kết quả. Vì vậy, nếu trong dãy mỗi số xuất hiện hai lần, chỉ trừ một số, thì XOR mọi số sẽ ra đúng số lẻ loi đó.',
        },
        {
          type: 'steps',
          items: [
            'Duyệt mọi tập con của $n$ phần tử bằng vòng lặp `for (int mask = 0; mask < (1 << n); mask++)`.',
            'Với mỗi mask, cho $i$ chạy từ 0 đến $n - 1$. Nếu `(mask >> i) & 1` bằng 1 thì phần tử thứ $i$ thuộc tập con.',
          ],
        },
        {
          type: 'p',
          text: 'Tổng chi phí là $O(n \\cdot 2^n)$, dùng được khi $n \\le 20$ (khoảng 20 triệu phép tính).',
        },
        {
          type: 'p',
          text: 'Để duyệt mọi tập con của một mask $m$, dùng vòng lặp `for (int s = m; s > 0; s = (s - 1) & m)`, rồi xét riêng tập rỗng $s = 0$ nếu cần.',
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
          text: 'Thấy $n \\le 20$ và cần thử mọi cách chọn thì nghĩ tới duyệt mask. Code ngắn hơn quay lui và dễ kiểm tra hơn. Duyệt tập con của mọi mask có tổng chi phí $O(3^n)$, dùng được khi $n$ khoảng 15 hoặc 16.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Toán tử `&`, `|`, `^` có **độ ưu tiên thấp hơn** `==`, nên `x & 1 == 0` bị hiểu là `x & (1 == 0)`. Luôn thêm ngoặc. Với $i \\ge 31$ phải viết `1LL << i`, nếu không sẽ bị tràn số.',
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
        'Có $2^n$ mask, mỗi mask tốn $O(n)$ để tính tổng, nên độ phức tạp là $O(n \\cdot 2^n)$, chạy kịp với $n \\le 20$. Chú ý đặt ngoặc trong `(mask >> i) & 1`.',
    },
  ],
};

export default content;
