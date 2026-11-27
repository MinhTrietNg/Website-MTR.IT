import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'euler-phi',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Hàm phi Euler `φ(n)` đếm số các số `k` trong `1..n` mà `gcd(k, n) = 1`. Ví dụ `φ(12) = 4` vì chỉ có 1, 5, 7, 11 nguyên tố cùng nhau với 12.',
        },
        {
          type: 'p',
          text: 'Nếu `n = p1^a1 · p2^a2 · ... · pk^ak` thì `φ(n) = n · (1 − 1/p1) · (1 − 1/p2) · ... · (1 − 1/pk)`. Mỗi thừa số `(1 − 1/p)` "loại đi" các bội của `p`. Với `12 = 2^2 · 3`: `φ(12) = 12 · 1/2 · 2/3 = 4`. Riêng số nguyên tố `p` có `φ(p) = p − 1`.',
        },
        {
          type: 'p',
          text: '**Định lý Euler:** nếu `gcd(a, m) = 1` thì `a^φ(m) ≡ 1 (mod m)`. Hệ quả: `a^b ≡ a^(b mod φ(m)) (mod m)`, giúp rút gọn số mũ khổng lồ. Ví dụ `3^100 mod 10`: `φ(10) = 4`, `100 mod 4 = 0`, nên kết quả là `3^0 = 1`. Định lý Fermat nhỏ là trường hợp riêng khi `m` nguyên tố.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            '**Tính một giá trị φ(n):** đặt `res = n`. Thử các `p` từ 2 tới `√n`; nếu `p | n` thì chia hết `p` khỏi `n` và gán `res -= res / p`. Nếu cuối cùng `n > 1` thì `n` là một ước nguyên tố nữa: `res -= res / n`. Độ phức tạp `O(√n)`.',
            '**Sàng φ cho 1..n:** khởi tạo `phi[i] = i`. Với mỗi `i` mà `phi[i] == i` (tức `i` nguyên tố), duyệt mọi bội `j` của `i` và gán `phi[j] -= phi[j] / i`. Độ phức tạp `O(n log log n)`.',
            '**Đếm cặp nguyên tố cùng nhau:** số cặp `1 ≤ a < b ≤ n` có `gcd(a, b) = 1` bằng `φ(2) + φ(3) + ... + φ(n)`, vì với mỗi `b` có đúng `φ(b)` giá trị `a < b` hợp lệ.',
          ],
        },
        {
          type: 'table',
          headers: ['n', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '12'],
          rows: [['φ(n)', '1', '1', '2', '2', '4', '2', '6', '4', '6', '4', '4']],
        },
        {
          type: 'p',
          text: 'Với `n = 6`: số cặp là `1 + 2 + 2 + 4 + 2 = 11`. Kiểm tra: có `C(6, 2) = 15` cặp, bỏ 4 cặp (2,4), (2,6), (3,6), (4,6), còn 11.',
        },
        {
          type: 'callout',
          tone: 'info',
          title: 'Mở rộng VOI: hàm Möbius',
          text: '`μ(1) = 1`; `μ(n) = 0` nếu `n` chia hết cho bình phương một số nguyên tố; còn lại `μ(n) = (−1)^k` với `k` là số ước nguyên tố. Tính chất then chốt: tổng `μ(d)` trên mọi ước `d` của `n` bằng 1 khi `n = 1` và bằng 0 khi `n > 1`. Nhờ đó số cặp có thứ tự `(a, b)` trong `[1, n]` với `gcd = 1` là `Σ μ(d) · ⌊n/d⌋^2`. Với `n = 6`: `36 − 9 − 4 − 1 + 1 = 23`. Ý tưởng "đổi điều kiện gcd = 1 thành tổng theo μ" gọi là **nghịch đảo Möbius**.',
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
          text: 'Luôn viết `res -= res / p` (chia trước rồi trừ) để mọi bước đều là số nguyên. Tổng các `φ(i)` tới `10^6` cỡ `3 · 10^11` nên phải cộng bằng `long long`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Rút gọn `b mod φ(m)` **chỉ đúng khi** `gcd(a, m) = 1`. Nếu không chắc nguyên tố cùng nhau, dùng dạng mở rộng: khi `b ≥ log2(m)` thì `a^b ≡ a^(b mod φ(m) + φ(m)) (mod m)`. Đừng quên trường hợp `n > 1` còn sót lại sau vòng lặp tới `√n`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Sàng phi và đếm cặp nguyên tố cùng nhau',
      source: `// Input: n (1 <= n <= 1e6)
// Output: phi(n), rồi số cặp 1 <= a < b <= n có gcd(a, b) = 1
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> phi(n + 1);
    for (int i = 0; i <= n; i++) phi[i] = i;
    for (int i = 2; i <= n; i++) {
        if (phi[i] != i) continue; // i không nguyên tố
        for (int j = i; j <= n; j += i)
            phi[j] -= phi[j] / i;  // nhân với (1 - 1/i)
    }
    long long pairs = 0; // tổng có thể vượt 2^31
    for (int b = 2; b <= n; b++) pairs += phi[b];
    cout << phi[n] << "\\n" << pairs << "\\n";
    return 0;
}`,
      explain: 'Sàng chạy trong `O(n log log n)`, bộ nhớ `O(n)`. Chú ý điều kiện `phi[i] == i` chỉ đúng với số nguyên tố vì mọi hợp số đã bị giảm trước khi tới lượt.',
    },
  ],
};

export default content;
