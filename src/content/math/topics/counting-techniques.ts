import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'counting-techniques',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Nhiều bài đếm khó thực ra là một bài quen thuộc "đội lốt". Bài này gom các kỹ thuật hay gặp nhất: chia kẹo, số Catalan, nguyên lý Dirichlet, đếm bằng song ánh và đếm phần bù.',
        },
        {
          type: 'p',
          text: '**Chia kẹo Euler (stars and bars).** Chia `n` viên kẹo giống nhau cho `k` bạn (mỗi bạn được `>= 0` viên) tương đương với xếp `n` ngôi sao và `k - 1` vạch ngăn trên một hàng: chọn vị trí cho vạch, được `C(n + k - 1, k - 1)` cách. Nếu mỗi bạn phải có ít nhất 1 viên, phát trước mỗi bạn 1 viên rồi chia nốt `n - k` viên: `C(n - 1, k - 1)`. Ví dụ `n = 5`, `k = 3`: có `C(7, 2) = 21` cách, và `C(4, 2) = 6` cách nếu ai cũng phải có kẹo.',
        },
        {
          type: 'p',
          text: 'Đây cũng là ví dụ của **song ánh**: ghép mỗi cách chia kẹo với đúng một dãy sao-vạch, nên hai bên có cùng số lượng. **Đếm phần bù:** khi số cách "xấu" dễ đếm hơn thì lấy tổng trừ đi số cách xấu.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'p',
          text: '**Số Catalan** `Cat(n) = C(2n, n) / (n + 1) = C(2n, n) - C(2n, n + 1)`, dãy bắt đầu `1, 1, 2, 5, 14, 42, 132`. Dấu hiệu nhận ra Catalan:',
        },
        {
          type: 'table',
          headers: ['Bài toán', 'Đáp án', 'Ví dụ n = 3'],
          rows: [
            ['Dãy ngoặc đúng gồm n cặp', '`Cat(n)`', '5: `((()))`, `(()())`, `(())()`, `()(())`, `()()()`'],
            ['Đường đi trên lưới n x n chỉ sang phải/lên, không vượt đường chéo', '`Cat(n)`', '5'],
            ['Cây nhị phân có n nút (phân biệt trái/phải)', '`Cat(n)`', '5'],
            ['Chia đa giác lồi n + 2 đỉnh thành tam giác bằng đường chéo', '`Cat(n)`', 'ngũ giác: 5'],
          ],
        },
        {
          type: 'p',
          text: '**Nguyên lý Dirichlet:** nhốt `n + 1` con thỏ vào `n` chuồng thì có chuồng chứa ít nhất 2 con. Ứng dụng kinh điển: trong `n` tổng tiền tố `S1, ..., Sn` cộng thêm `S0 = 0`, tức `n + 1` số, có hai số cùng số dư khi chia `n`, nên **luôn có đoạn con có tổng chia hết cho `n`**.',
        },
        {
          type: 'p',
          text: '**Mở rộng: định lý Lucas** dùng khi modulo `p` nguyên tố **nhỏ** và `n >= p` (giai thừa chứa `p` nên bằng 0). Viết `n`, `k` ở hệ cơ số `p`; `C(n, k) mod p` bằng tích `C(n_i, k_i) mod p` của từng cặp chữ số.',
        },
        {
          type: 'steps',
          items: [
            'Ví dụ `C(8, 4) mod 3`: `8 = 22` và `4 = 11` trong cơ số 3.',
            'Tích các cặp chữ số: `C(2, 1) * C(2, 1) = 4 ≡ 1 (mod 3)`.',
            'Kiểm tra: `C(8, 4) = 70 = 3 * 23 + 1`. Khớp. Nếu có chữ số `k_i > n_i` thì kết quả bằng 0.',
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
          text: 'Tính tay đáp án với `n = 1, 2, 3, 4`. Ra `1, 2, 5, 14` thì gần như chắc chắn là Catalan. Ràng buộc kiểu "mỗi phần ít nhất `L`" thì phát trước `L` rồi quay về chia kẹo thường.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Mảng giai thừa phải đủ lớn cho `n + k - 1` hoặc `2n`, không chỉ `n`. Phân biệt kẹo **giống nhau** (chia kẹo) với đồ vật **khác nhau** (`k^n` cách). Trường hợp `n < k` với điều kiện mỗi bạn ít nhất 1 viên thì đáp án là 0.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Chia kẹo và số Catalan modulo 1e9+7',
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
        'Tiền xử lý `O(N)`, mỗi công thức `O(1)`. Catalan được tính bằng hiệu hai tổ hợp nên phải cộng `MOD` trước khi lấy dư để tránh số âm.',
    },
  ],
};

export default content;
