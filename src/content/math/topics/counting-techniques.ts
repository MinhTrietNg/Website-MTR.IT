import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'counting-techniques',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Nhiều bài đếm khó thực ra là một bài quen thuộc được phát biểu theo cách khác. Bài này gom các kỹ thuật hay gặp: chia kẹo, số Catalan, nguyên lý Dirichlet, đếm bằng song ánh và đếm phần bù.',
        },
        {
          type: 'p',
          text: 'Bài **chia kẹo Euler** (stars and bars) hỏi số cách chia $n$ viên kẹo giống nhau cho $k$ người, mỗi người được từ 0 viên trở lên. Xếp $n$ ngôi sao và $k - 1$ vạch ngăn trên một hàng gồm $n + k - 1$ vị trí. Mỗi cách chia ứng với đúng một cách chọn $k - 1$ vị trí làm vạch.',
        },
        {
          type: 'p',
          text: 'Số cách chọn $k$ phần tử từ $n$ phần tử ký hiệu là $\\binom{n}{k}$. Vậy số cách chia kẹo là:',
        },
        {
          type: 'math',
          tex: '\\binom{n + k - 1}{k - 1}',
          caption: 'Chia kẹo, mỗi người từ 0 viên trở lên',
        },
        {
          type: 'p',
          text: 'Nếu mỗi người phải có ít nhất 1 viên, phát trước mỗi người 1 viên rồi chia nốt $n - k$ viên còn lại, được $\\binom{n-1}{k-1}$ cách. Ví dụ với $n = 5$, $k = 3$, có $\\binom{7}{2} = 21$ cách chia, và $\\binom{4}{2} = 6$ cách nếu ai cũng phải có kẹo.',
        },
        {
          type: 'p',
          text: 'Cách đếm trên dùng **song ánh**: ghép mỗi cách chia kẹo với đúng một dãy sao và vạch, nên hai bên có cùng số lượng.',
        },
        {
          type: 'p',
          text: '**Đếm phần bù** là lấy tổng số cách trừ đi số cách không thỏa mãn đề. Cách này dùng khi số cách không thỏa mãn dễ đếm hơn.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'p',
          text: '**Số Catalan** thứ $n$, ký hiệu $\\operatorname{Cat}(n)$, tính được theo hai cách:',
        },
        {
          type: 'math',
          tex: '\\operatorname{Cat}(n) = \\frac{1}{n+1} \\binom{2n}{n} = \\binom{2n}{n} - \\binom{2n}{n+1}',
          caption: 'Số Catalan',
        },
        {
          type: 'p',
          text: 'Tính từ $n = 0$, dãy số Catalan bắt đầu bằng $1, 1, 2, 5, 14, 42, 132$. Các bài toán dưới đây đều có đáp án $\\operatorname{Cat}(n)$:',
        },
        {
          type: 'table',
          headers: ['Bài toán', 'Đáp án', 'Với $n = 3$'],
          rows: [
            ['Dãy ngoặc đúng gồm $n$ cặp', '$\\operatorname{Cat}(n)$', '5: `((()))`, `(()())`, `(())()`, `()(())`, `()()()`'],
            ['Đường đi trên lưới $n \\times n$ chỉ sang phải hoặc lên, không vượt đường chéo', '$\\operatorname{Cat}(n)$', '5'],
            ['Cây nhị phân có $n$ nút, phân biệt con trái và con phải', '$\\operatorname{Cat}(n)$', '5'],
            ['Chia đa giác lồi $n + 2$ đỉnh thành tam giác bằng các đường chéo', '$\\operatorname{Cat}(n)$', 'Ngũ giác: 5'],
          ],
        },
        {
          type: 'p',
          text: '**Nguyên lý Dirichlet**: nhốt $n + 1$ con thỏ vào $n$ chuồng thì có chuồng chứa ít nhất 2 con.',
        },
        {
          type: 'p',
          text: 'Ứng dụng hay gặp: mọi dãy $n$ số nguyên đều có một đoạn con có tổng chia hết cho $n$. Xét $n + 1$ tổng tiền tố $S[0] = 0, S[1], \\dots, S[n]$. Chỉ có $n$ số dư khi chia cho $n$, nên có hai tổng $S[i]$, $S[j]$ với $i < j$ cùng số dư. Khi đó đoạn từ phần tử thứ $i + 1$ đến phần tử thứ $j$ có tổng $S[j] - S[i]$ chia hết cho $n$.',
        },
        {
          type: 'p',
          text: 'Phần mở rộng là **định lý Lucas**, dùng khi modulo $p$ là số nguyên tố nhỏ và $n \\ge p$. Khi đó $n! = 1 \\cdot 2 \\cdots n$ chứa thừa số $p$ nên chia hết cho $p$, và cách tính bằng giai thừa không dùng được.',
        },
        {
          type: 'p',
          text: 'Viết $n$ và $k$ ở hệ cơ số $p$, gọi $n_i$, $k_i$ là chữ số ở vị trí $i$. Định lý Lucas cho:',
        },
        {
          type: 'math',
          tex: '\\binom{n}{k} \\equiv \\prod_{i} \\binom{n_i}{k_i} \\pmod{p}',
          caption: 'Định lý Lucas',
        },
        {
          type: 'p',
          text: 'Ở đây $a \\equiv b \\pmod{p}$ nghĩa là $a$ và $b$ có cùng số dư khi chia cho $p$. Vế phải là tích các $\\binom{n_i}{k_i}$ lấy trên mọi vị trí chữ số $i$. Nếu có vị trí mà $k_i > n_i$ thì $\\binom{n_i}{k_i} = 0$, nên kết quả bằng 0.',
        },
        {
          type: 'steps',
          items: [
            'Tính $\\binom{8}{4}$ theo modulo 3. Ở hệ cơ số 3, $8 = 22_3$ và $4 = 11_3$.',
            'Nhân tổ hợp của từng cặp chữ số: $\\binom{2}{1} \\cdot \\binom{2}{1} = 4 \\equiv 1 \\pmod{3}$.',
            'Kiểm tra: $\\binom{8}{4} = 70 = 3 \\cdot 23 + 1$, khớp với kết quả trên.',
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
          title: 'Mẹo nhận dạng',
          text: 'Tính tay đáp án với $n = 1, 2, 3, 4$. Ra $1, 2, 5, 14$ thì gần như chắc chắn là Catalan. Nếu mỗi phần phải có ít nhất $L$ viên, phát trước mỗi phần $L$ viên rồi quay về bài chia kẹo thường.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Mảng giai thừa phải đủ chỗ cho $n + k - 1$ hoặc $2n$, lớn hơn $n$ của đề. Phân biệt kẹo giống nhau (bài chia kẹo) với đồ vật khác nhau ($k^n$ cách). Khi $n < k$ mà mỗi người phải có ít nhất 1 viên thì đáp án là 0.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Chia kẹo và số Catalan modulo 10⁹ + 7',
      source: `// Input: n k (1 <= n, k <= 1e6)
// Output: số cách chia n kẹo cho k bạn (mỗi bạn >= 0), (mỗi bạn >= 1), và Catalan(n)
#include <bits/stdc++.h>
using namespace std;
typedef long long ll;

const ll MOD = 1e9 + 7;
const int N = 2000005;  // đủ cho n + k - 1 và 2n
ll fact[N], invFact[N];

ll power(ll a, ll b) {
    ll res = 1;
    a %= MOD;
    while (b > 0) {
        if (b & 1) res = res * a % MOD;
        a = a * a % MOD;
        b >>= 1;
    }
    return res;
}

ll C(ll n, ll k) {
    if (k < 0 || k > n || n < 0) return 0;
    return fact[n] * invFact[k] % MOD * invFact[n - k] % MOD;
}

int main() {
    fact[0] = 1;
    for (int i = 1; i < N; i++) fact[i] = fact[i - 1] * i % MOD;
    invFact[N - 1] = power(fact[N - 1], MOD - 2);
    for (int i = N - 1; i >= 1; i--) invFact[i - 1] = invFact[i] * i % MOD;

    ll n, k;
    cin >> n >> k;
    ll atLeast0 = C(n + k - 1, k - 1);  // n sao, k - 1 vạch
    ll atLeast1 = C(n - 1, k - 1);      // phát trước mỗi bạn 1 viên
    // Catalan(n) = C(2n, n) - C(2n, n + 1), cộng MOD để không âm
    ll cat = (C(2 * n, n) - C(2 * n, n + 1) + MOD) % MOD;
    cout << atLeast0 << '\\n' << atLeast1 << '\\n' << cat << '\\n';
    return 0;
}
`,
      explain:
        'Tiền xử lý mất $O(N)$, mỗi công thức tính trong $O(1)$. Số Catalan được tính bằng hiệu hai tổ hợp, nên phải cộng `MOD` trước khi lấy dư để tránh số âm.',
    },
  ],
};

export default content;
