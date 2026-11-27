import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'sieve',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Khi phải kiểm tra nhiều số có nguyên tố không, chia thử từng số sẽ quá chậm. **Sàng Eratosthenes** làm ngược lại. Ta không hỏi từng số có ước hay không, mà lấy mỗi số nguyên tố $p$ và gạch bỏ mọi bội của nó. Số nào còn sót lại là số nguyên tố.',
        },
        {
          type: 'p',
          text: 'Ví dụ sàng các số từ 2 đến 20. Gạch bội của 2 bắt đầu từ 4, gồm $4, 6, 8, \\dots, 20$. Gạch bội của 3 bắt đầu từ 9, gồm 9, 12, 15, 18; trong đó 12 và 18 đã bị gạch từ trước.',
        },
        {
          type: 'p',
          text: 'Đến $p = 5$ thì $5 \\cdot 5 = 25 > 20$ nên dừng. Các số còn lại là 2, 3, 5, 7, 11, 13, 17, 19.',
        },
        {
          type: 'p',
          text: 'Vì sao bắt đầu gạch từ $p^2$? Các bội nhỏ hơn như $2p$, $3p$ đã bị gạch khi xét các số nguyên tố nhỏ hơn $p$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Tạo mảng `isPrime` với chỉ số từ 0 đến $N$, mọi phần tử bằng `true`. Sau đó gán `isPrime[0] = isPrime[1] = false`.',
            'Cho $p$ chạy từ 2 trong khi $p^2 \\le N$. Nếu $p$ chưa bị gạch thì gạch các số $p^2, p^2 + p, p^2 + 2p, \\dots$ không vượt quá $N$, tức gán `false` cho chúng.',
          ],
        },
        {
          type: 'p',
          text: 'Sàng chạy trong $O(N \\log \\log N)$, đủ nhanh với $N = 10^7$. Ở đây $\\log N$ là số mũ $k$ thỏa $2^k = N$, khoảng 23 khi $N = 10^7$; lấy $\\log$ thêm một lần nữa chỉ còn khoảng 5.',
        },
        {
          type: 'p',
          text: '**Sàng đếm ước** dùng cùng ý tưởng gạch theo bội. Với mỗi $d$ từ 1 đến $N$, duyệt các bội $d, 2d, 3d, \\dots$ của $d$ và tăng số ước của mỗi bội thêm 1 (câu lệnh `cntDiv[j]++` trong code mẫu). Muốn có tổng các ước thì cộng $d$ thay cho 1. Tổng số bước là:',
        },
        {
          type: 'math',
          tex: '\\frac{N}{1} + \\frac{N}{2} + \\cdots + \\frac{N}{N} \\approx N \\ln N',
          caption: 'Số bước của sàng đếm ước',
        },
        {
          type: 'p',
          text: 'Logarit tự nhiên của $N$ ký hiệu là $\\ln N$; với $N = 10^6$ thì $\\ln N \\approx 14$. Vì vậy sàng đếm ước tốn $O(N \\log N)$.',
        },
        {
          type: 'p',
          text: 'Cả hai sàng đều là **tiền xử lý**: tính một lần, rồi trả lời mỗi truy vấn trong $O(1)$. Ví dụ, gọi $\\mathit{pc}[x]$ là số các số nguyên tố không vượt quá $x$; mảng cộng dồn này tính một lần ngay sau khi sàng. Bảng dưới so sánh các cách làm khi có $Q$ truy vấn, mỗi số không vượt quá $N$.',
        },
        {
          type: 'table',
          headers: ['Cách làm', 'Một số', '$Q$ truy vấn đến $N$'],
          rows: [
            ['Chia thử đến căn bậc hai', '$O(\\sqrt{x})$', '$O(Q \\sqrt{N})$, chậm khi $Q$ lớn'],
            ['Sàng và mảng tra', 'Tra $O(1)$', '$O(N \\log \\log N + Q)$'],
            ['Sàng đếm ước theo bội', 'Tra $O(1)$', '$O(N \\log N + Q)$'],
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
          text: 'Khi sàng tới $10^7$, dùng `vector<char>` hoặc `vector<bool>` để tiết kiệm bộ nhớ, và khai báo ngoài `main` (mảng toàn cục) để tránh tràn stack. Khi giới hạn lớn, viết `(long long)p * p` hoặc điều kiện `p <= N / p` để tránh tràn `int`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên gán `isPrime[0]` và `isPrime[1]` bằng `false`. Sàng đếm ước tốn $O(N \\log N)$ thời gian và một mảng `int`, nên chỉ làm tới khoảng $10^6$ hoặc $10^7$, không làm tới $10^8$.',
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
      explain:
        'Tiền xử lý mất $O(N \\log \\log N)$ cho sàng nguyên tố và $O(N \\log N)$ cho sàng đếm ước, sau đó mỗi truy vấn tốn $O(1)$. Muốn sàng nguyên tố tới $10^7$ chỉ cần sửa dòng `const int N = 1000000;`. Khi đó nên tách phần đếm ước ra với giới hạn nhỏ hơn.',
    },
  ],
};

export default content;
