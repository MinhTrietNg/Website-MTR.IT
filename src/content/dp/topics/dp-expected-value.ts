import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'dp-expected-value',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Kỳ vọng** là giá trị trung bình nếu lặp lại thí nghiệm rất nhiều lần: `E[X] = tổng (giá trị × xác suất)`. Tung một xúc xắc 6 mặt thì kỳ vọng số chấm là `(1 + 2 + ... + 6) / 6 = 3.5`.',
        },
        {
          type: 'p',
          text: 'Công cụ mạnh nhất là **tuyến tính của kỳ vọng**: `E[X + Y] = E[X] + E[Y]`, đúng cả khi `X` và `Y` phụ thuộc nhau. Ví dụ tung 10 xúc xắc, kỳ vọng tổng là `10 × 3.5 = 35`, không cần xét `6^10` khả năng.',
        },
        {
          type: 'p',
          text: 'Khi quá trình đi qua nhiều trạng thái, ta dùng QHĐ theo hai hướng. **Xác suất tiến**: `P[v]` = xác suất đi qua trạng thái `v`, lan từ trạng thái đầu sang các trạng thái sau. **Kỳ vọng lùi**: `E[v]` = kỳ vọng chi phí còn lại tính từ `v` đến lúc kết thúc, tính từ trạng thái cuối ngược về.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Xác định trạng thái và các bước chuyển kèm xác suất `p` (tổng các `p` từ một trạng thái bằng 1).',
            'Xác suất tiến: `P[start] = 1`; duyệt trạng thái theo thứ tự, với mỗi bước chuyển `u → v` cộng `P[v] += P[u] × p`.',
            'Kỳ vọng lùi: trạng thái kết thúc có `E = 0`; các trạng thái khác `E[u] = chi phí một bước + tổng p × E[v]`. Duyệt ngược để `E[v]` có trước `E[u]`.',
            'Nếu `E[u]` xuất hiện ở cả hai vế (có bước chuyển quay về chính `u` với xác suất `q`), chuyển vế: `E[u] = (phần còn lại) / (1 − q)`.',
            'Đề yêu cầu in phân số `P/Q` theo modulo nguyên tố `M`: thay phép chia bằng nhân nghịch đảo `Q^(M−2) mod M`. Mọi phép tính đều làm theo modulo.',
          ],
        },
        {
          type: 'p',
          text: 'Ví dụ: đứng ở ô 0, mỗi lượt tung xúc xắc được `d` thì tiến `d` ô, vượt quá ô `n` thì dừng tại ô `n`. Hỏi kỳ vọng số lượt để tới ô `n = 2`.',
        },
        {
          type: 'table',
          headers: ['Ô i', 'Các ô tới được (xác suất 1/6 mỗi mặt)', 'E[i]'],
          rows: [
            ['2', 'đã tới đích', '`0`'],
            ['1', 'mọi mặt đều tới ô 2', '`1 + 6/6 × 0 = 1`'],
            ['0', 'mặt 1 tới ô 1, mặt 2..6 tới ô 2', '`1 + 1/6 × 1 + 5/6 × 0 = 7/6`'],
          ],
        },
        {
          type: 'p',
          text: 'Theo modulo `998244353`, đáp án `7/6` được in ra là `7 × 6^(M−2) mod M = 166374060`.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Chọn hướng QHĐ',
          text: 'Hỏi "xác suất kết thúc ở đâu" thì làm tiến từ trạng thái đầu. Hỏi "kỳ vọng số bước/chi phí" thì làm lùi từ trạng thái cuối: công thức gọn và không phải chia cho xác suất tới được trạng thái. Bài đếm tổng phức tạp thì thử tách thành tổng các biến chỉ thị 0/1 và dùng tuyến tính của kỳ vọng.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Làm với số thực rồi mới đổi sang modulo là sai, phải tính modulo từ đầu. Quên trường hợp bước chuyển về chính trạng thái hiện tại (vòng lặp) nên công thức tự gọi chính nó. Nhân hai số modulo gần `10^9` phải dùng `long long`. Với đáp án số thực, in đủ chữ số thập phân theo đề.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Kỳ vọng số lượt tung xúc xắc để tới ô n (in theo modulo)',
      source: `// Input: n (1 <= n <= 1e6). Từ ô 0, mỗi lượt tung xúc xắc 6 mặt được d thì tiến d ô,
// vượt quá n thì dừng ở n. Output: kỳ vọng số lượt, dạng P * Q^(-1) mod 998244353
#include <bits/stdc++.h>
using namespace std;

const long long MOD = 998244353;

long long power(long long a, long long e) {
    long long r = 1;
    a %= MOD;
    while (e > 0) {
        if (e & 1) r = r * a % MOD;
        a = a * a % MOD;
        e >>= 1;
    }
    return r;
}

int main() {
    int n;
    cin >> n;
    long long inv6 = power(6, MOD - 2);  // nghịch đảo của 6 theo modulo nguyên tố
    vector<long long> E(n + 1, 0);       // E[i]: kỳ vọng số lượt còn lại từ ô i
    for (int i = n - 1; i >= 0; i--) {   // QHĐ lùi: E[n] = 0
        long long sum = 0;
        for (int d = 1; d <= 6; d++)
            sum += E[min(n, i + d)];
        sum %= MOD;
        E[i] = (1 + sum * inv6) % MOD;   // 1 lượt vừa tung + trung bình phần còn lại
    }
    cout << E[0] << "\\n";
    return 0;
}
`,
      explain:
        'Độ phức tạp `O(6n)` thời gian và `O(n)` bộ nhớ. Mọi phép chia cho 6 được thay bằng nhân `inv6`; ở đây mọi bước đều tiến lên nên không có vòng lặp về chính trạng thái.',
    },
  ],
};

export default content;
