import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'dp-expected-value',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Kỳ vọng** của một đại lượng ngẫu nhiên $X$ là giá trị trung bình của $X$ khi lặp lại thí nghiệm nhiều lần. Kỳ vọng bằng tổng các tích giá trị nhân xác suất:',
        },
        {
          type: 'math',
          tex: 'E(X) = \\sum_{x} x \\cdot P(X = x)',
          caption: 'Định nghĩa kỳ vọng',
        },
        {
          type: 'p',
          text: 'Tổng lấy trên mọi giá trị $x$ mà $X$ có thể nhận, còn $P(X = x)$ là xác suất để $X$ bằng $x$. Tung một xúc xắc 6 mặt thì kỳ vọng số chấm là $(1 + 2 + \\cdots + 6)/6 = 3{,}5$.',
        },
        {
          type: 'p',
          text: 'Công cụ hay dùng nhất là **tuyến tính của kỳ vọng**: $E(X + Y) = E(X) + E(Y)$, đúng cả khi $X$ và $Y$ phụ thuộc nhau. Ví dụ tung 10 xúc xắc thì kỳ vọng tổng số chấm là $10 \\cdot 3{,}5 = 35$, không cần xét $6^{10}$ khả năng.',
        },
        {
          type: 'p',
          text: 'Khi quá trình đi qua nhiều trạng thái, ta dùng quy hoạch động theo một trong hai hướng:',
        },
        {
          type: 'list',
          items: [
            '**Xác suất tiến**: $P[v]$ là xác suất đi qua trạng thái $v$, lan từ trạng thái đầu sang các trạng thái sau.',
            '**Kỳ vọng lùi**: $E[v]$ là kỳ vọng chi phí còn lại từ $v$ tới lúc kết thúc, tính từ trạng thái cuối ngược về.',
          ],
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Xác định trạng thái và các bước chuyển kèm xác suất $p$. Tổng xác suất các bước chuyển từ một trạng thái bằng 1.',
            'Xác suất tiến: gán $P[\\mathit{start}] = 1$ rồi duyệt trạng thái theo thứ tự. Với mỗi bước chuyển $u \\to v$ có xác suất $p$, cộng $P[u] \\cdot p$ vào $P[v]$.',
            'Kỳ vọng lùi: trạng thái kết thúc có $E = 0$. Với trạng thái $u$ khác, $E[u]$ bằng chi phí một bước cộng tổng các $p \\cdot E[v]$ trên mọi bước chuyển $u \\to v$. Duyệt ngược để $E[v]$ có trước $E[u]$.',
            'Nếu có bước chuyển quay về chính $u$ với xác suất $q$ thì $E[u]$ xuất hiện ở cả hai vế. Chuyển vế được $(1 - q) E[u] = R$, với $R$ là phần còn lại, nên $E[u] = R/(1 - q)$.',
            'Nếu đề yêu cầu in phân số $P/Q$ theo modulo nguyên tố $M$, thay phép chia cho $Q$ bằng phép nhân với nghịch đảo $Q^{M-2} \\bmod M$. Ở đây $x \\bmod M$ là số dư khi chia $x$ cho $M$. Mọi phép tính đều làm theo modulo.',
          ],
        },
        {
          type: 'p',
          text: 'Ví dụ: đứng ở ô 0, mỗi lượt tung xúc xắc được $d$ thì tiến $d$ ô, vượt quá ô $n$ thì dừng tại ô $n$. Tính kỳ vọng số lượt để tới ô $n = 2$.',
        },
        {
          type: 'table',
          headers: ['Ô $i$', 'Các ô tới được (mỗi mặt có xác suất 1/6)', '$E[i]$'],
          rows: [
            ['2', 'đã tới đích', '0'],
            ['1', 'mọi mặt đều tới ô 2', '$1 + (6/6) \\cdot 0 = 1$'],
            ['0', 'mặt 1 tới ô 1, mặt 2 đến 6 tới ô 2', '$1 + (1/6) \\cdot 1 + (5/6) \\cdot 0 = 7/6$'],
          ],
        },
        {
          type: 'p',
          text: 'Với $M = 998\\,244\\,353$, đáp án $7/6$ được in ra là $(7 \\cdot 6^{M-2}) \\bmod M$, tức `166374060`.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Chọn hướng quy hoạch động',
          text: 'Khi bài hỏi xác suất kết thúc ở mỗi trạng thái, làm tiến từ trạng thái đầu. Khi bài hỏi kỳ vọng số bước hay kỳ vọng chi phí, làm lùi từ trạng thái cuối. Cách này cho công thức gọn và không phải chia cho xác suất tới được trạng thái. Với bài tính tổng phức tạp, thử tách thành tổng các biến chỉ thị 0/1 rồi dùng tuyến tính của kỳ vọng.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Tính bằng số thực rồi mới đổi sang modulo là sai, phải tính theo modulo từ đầu. Có bước chuyển về chính trạng thái hiện tại mà quên chuyển vế thì công thức tự gọi chính nó. Nhân hai số modulo gần $10^9$ phải dùng `long long`. Với đáp án số thực, in đủ số chữ số thập phân theo đề.',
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
        'Độ phức tạp $O(n)$ thời gian, vì mỗi trạng thái xét 6 mặt xúc xắc, và $O(n)$ bộ nhớ. Mọi phép chia cho 6 được thay bằng phép nhân với `inv6`. Ở đây mọi bước đều tiến lên, nên không có bước chuyển quay về chính trạng thái.',
    },
  ],
};

export default content;
