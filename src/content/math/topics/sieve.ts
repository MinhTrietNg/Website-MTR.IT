import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'sieve',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Khi phải kiểm tra **rất nhiều** số có nguyên tố không, chia thử từng số sẽ quá chậm. Sàng Eratosthenes làm ngược lại: thay vì hỏi "số này có ước không", ta lấy mỗi số nguyên tố `p` và **gạch bỏ mọi bội của nó**. Số nào còn sót lại là số nguyên tố.',
        },
        {
          type: 'p',
          text: 'Ví dụ sàng đến 20. Gạch bội của 2 từ 4: 4, 6, 8, ..., 20. Gạch bội của 3 từ 9: 9, 15 (12, 18 đã gạch). Đến `p = 5` thì `5 · 5 = 25 > 20`, dừng. Còn lại: 2, 3, 5, 7, 11, 13, 17, 19.',
        },
        {
          type: 'p',
          text: 'Vì sao bắt đầu gạch từ `p · p`? Các bội nhỏ hơn như `2p`, `3p` đã bị gạch bởi số nguyên tố nhỏ hơn rồi.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Tạo mảng `isPrime[0..N]` gán `true`, rồi gán `isPrime[0] = isPrime[1] = false`.',
            'Với `p` từ 2 khi `p * p <= N`: nếu `isPrime[p]` thì gạch `p*p, p*p + p, p*p + 2p, ...` (gán `false`).',
            'Sàng xong trong `O(N log log N)`, đủ nhanh với `N = 10^7`.',
            '**Sàng đếm ước**: với mỗi `d` từ 1 đến `N`, duyệt các bội `d, 2d, 3d, ...` và cộng `cnt[bội] += 1` (hoặc `sum[bội] += d` để có tổng ước). Tổng số bước là `N/1 + N/2 + ... ≈ N ln N`.',
            '**Tiền xử lý**: tính một lần, rồi trả lời mỗi truy vấn trong `O(1)`. Ví dụ mảng cộng dồn `pc[x]` = số số nguyên tố `<= x`.',
          ],
        },
        {
          type: 'table',
          headers: ['Cách làm', 'Một số', 'Q truy vấn đến N'],
          rows: [
            ['Chia thử đến căn', '`O(√x)`', '`O(Q√N)`: chậm khi Q lớn'],
            ['Sàng + mảng tra', 'Tra `O(1)`', '`O(N log log N + Q)`'],
            ['Sàng đếm ước theo bội', 'Tra `O(1)`', '`O(N log N + Q)`'],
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
          title: 'Mẹo cài đặt',
          text: 'Với `N = 10^7`, dùng `vector<char>` hoặc `vector<bool>` để tiết kiệm bộ nhớ, và khai báo ngoài `main` (mảng toàn cục) để tránh tràn stack. Viết `(long long)p * p` hoặc điều kiện `p <= N / p` khi `N` lớn.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên gán `isPrime[0]` và `isPrime[1]` bằng `false`. Sàng đếm ước tốn `O(N log N)` và mảng `int`, nên chỉ làm tới khoảng `10^6`–`10^7`, đừng làm tới `10^8`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Sàng nguyên tố và sàng đếm ước, trả lời nhiều truy vấn',
      source: `// Input: Q, rồi Q dòng mỗi dòng một số x (1 <= x <= 10^6)
// Output: mỗi truy vấn in: x có nguyên tố không, số số nguyên tố <= x, số ước của x
#include <bits/stdc++.h>
using namespace std;

const int N = 1000000;
vector<char> isPrime(N + 1, 1);
int pc[N + 1];   // pc[x] = số số nguyên tố <= x
int cntDiv[N + 1];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    isPrime[0] = isPrime[1] = 0;
    for (int p = 2; (long long)p * p <= N; p++)
        if (isPrime[p])
            for (int j = p * p; j <= N; j += p) // bắt đầu từ p*p
                isPrime[j] = 0;
    for (int x = 1; x <= N; x++) pc[x] = pc[x - 1] + isPrime[x];

    // Mỗi d là ước của d, 2d, 3d, ...
    for (int d = 1; d <= N; d++)
        for (int j = d; j <= N; j += d)
            cntDiv[j]++;

    int q;
    cin >> q;
    while (q--) {
        int x;
        cin >> x;
        cout << (isPrime[x] ? "YES" : "NO") << " " << pc[x] << " "
             << cntDiv[x] << "\\n";
    }
    return 0;
}
`,
      explain: 'Tiền xử lý `O(N log log N)` cho sàng nguyên tố và `O(N log N)` cho sàng đếm ước, sau đó mỗi truy vấn `O(1)`. Muốn sàng nguyên tố tới `10^7` chỉ cần tăng `N`, nhưng nên tách riêng phần đếm ước với giới hạn nhỏ hơn.',
    },
  ],
};

export default content;
