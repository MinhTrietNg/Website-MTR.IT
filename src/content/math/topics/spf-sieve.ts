import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'spf-sieve',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Sàng Eratosthenes chỉ cho biết một số có nguyên tố hay không. Nếu lưu thêm `spf[x]` là **ước nguyên tố nhỏ nhất** của `x`, ta phân tích được mọi số `x ≤ 10^7` thành thừa số nguyên tố: chia `x` cho `spf[x]` liên tục tới khi còn 1. Mỗi lần chia `x` giảm ít nhất một nửa nên chỉ mất `O(log x)` bước.',
        },
        {
          type: 'p',
          text: 'Ví dụ `x = 360`: `spf = 2` → 180 → 90 → 45; `spf[45] = 3` → 15 → 5; `spf[5] = 5` → 1. Vậy `360 = 2^3 · 3^2 · 5`.',
        },
        {
          type: 'p',
          text: 'Khi cần số nguyên tố trong đoạn `[L, R]` với `R` tới `10^12` nhưng `R − L ≤ 10^6`, ta không sàng nổi từ 1 tới `R`. Nhận xét: hợp số `x ≤ R` luôn có ước nguyên tố `≤ √R ≤ 10^6`. Vì vậy chỉ cần sàng các số nguyên tố tới `√R`, rồi dùng chúng gạch bội trên riêng đoạn `[L, R]`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            '**Sàng tuyến tính:** duyệt `i` từ 2 tới `n`. Nếu `spf[i] = 0` thì `i` nguyên tố: gán `spf[i] = i`, thêm vào danh sách `primes`.',
            'Với mỗi `p` trong `primes` (tăng dần) mà `p ≤ spf[i]` và `i · p ≤ n`: gán `spf[i · p] = p`. Mỗi hợp số được gán **đúng một lần**, nên tổng thời gian là `O(n)`.',
            '**Sàng trên đoạn:** sàng các số nguyên tố tới `√R`. Tạo mảng `isPrime` dài `R − L + 1`, ban đầu đều đúng.',
            'Với mỗi nguyên tố `p`, gạch các bội `j` từ `max(p · p, ⌈L / p⌉ · p)` tới `R`, bước `p`: gán `isPrime[j − L] = false`. Nhớ loại số 1 nếu `L = 1`.',
          ],
        },
        {
          type: 'table',
          headers: ['x', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
          rows: [['spf[x]', '2', '3', '2', '5', '2', '7', '2', '3', '2', '11', '2']],
        },
        {
          type: 'table',
          headers: ['Cách', 'Thời gian', 'Bộ nhớ', 'Dùng khi'],
          rows: [
            ['Sàng Eratosthenes thường', '`O(n log log n)`', '`O(n)`', 'Chỉ cần kiểm tra nguyên tố'],
            ['Sàng tuyến tính + spf', '`O(n)`', '`O(n)` số int', 'Phân tích nhiều số `≤ 10^7`'],
            ['Sàng trên đoạn', '`O(√R + (R − L) log log R)`', '`O(√R + R − L)`', '`R` tới `10^12`, đoạn ngắn'],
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
          text: 'Mảng `spf` tới `10^7` dùng kiểu `int` (khoảng 40 MB); nếu giới hạn bộ nhớ chặt, khai báo toàn cục và tránh `vector<long long>`. Trong sàng đoạn, chỉ số mảng là `j − L` để mảng chỉ dài `R − L + 1`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Trong sàng đoạn, phép `p · p` và `⌈L / p⌉ · p` phải tính bằng `long long`. Bắt đầu gạch từ `max(p · p, ...)` để không gạch nhầm chính `p` khi `p` nằm trong đoạn. Quên xử lý `L = 1` sẽ đếm số 1 là nguyên tố.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Sàng tuyến tính tính spf và phân tích thừa số',
      source: `// Input: q, sau đó q số x (2 <= x <= 1e7)
// Output: mỗi dòng là phân tích x dạng p^e, viết tăng dần
#include <bits/stdc++.h>
using namespace std;

const int MAXN = 10000000;
int spf[MAXN + 1];
vector<int> primes;

void sieve(int n) {
    for (int i = 2; i <= n; i++) {
        if (spf[i] == 0) { spf[i] = i; primes.push_back(i); }
        for (int p : primes) {
            // dừng khi p vượt spf[i]: mỗi hợp số chỉ được gán một lần
            if (p > spf[i] || (long long)i * p > n) break;
            spf[i * p] = p;
        }
    }
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int q;
    cin >> q;
    vector<int> xs(q);
    int mx = 2;
    for (auto &x : xs) { cin >> x; mx = max(mx, x); }
    sieve(mx);
    for (int x : xs) {
        bool first = true;
        while (x > 1) {
            int p = spf[x], e = 0;
            while (x % p == 0) { x /= p; e++; } // chia hết lũy thừa của p
            cout << (first ? "" : " ") << p << "^" << e;
            first = false;
        }
        cout << "\\n";
    }
    return 0;
}`,
      explain: 'Sàng `O(n)`, mỗi truy vấn phân tích trong `O(log x)`. Chỉ sàng tới giá trị lớn nhất cần dùng để tiết kiệm thời gian.',
    },
    {
      title: 'Đếm và liệt kê số nguyên tố trong đoạn [L, R]',
      source: `// Input: L R (1 <= L <= R <= 1e12, R - L <= 1e6)
// Output: dòng 1 là số lượng số nguyên tố, dòng 2 liệt kê chúng
#include <bits/stdc++.h>
using namespace std;

int main() {
    long long L, R;
    cin >> L >> R;
    long long lim = sqrtl((long double)R);
    while (lim * lim > R) lim--;
    while ((lim + 1) * (lim + 1) <= R) lim++;

    // sàng thường các số nguyên tố tới sqrt(R)
    vector<bool> small(lim + 1, true);
    vector<long long> primes;
    for (long long i = 2; i <= lim; i++) {
        if (!small[i]) continue;
        primes.push_back(i);
        for (long long j = i * i; j <= lim; j += i) small[j] = false;
    }

    vector<bool> isPrime(R - L + 1, true);
    for (long long p : primes) {
        long long start = max(p * p, (L + p - 1) / p * p); // bội đầu tiên >= L
        for (long long j = start; j <= R; j += p) isPrime[j - L] = false;
    }
    if (L == 1) isPrime[0] = false; // 1 không phải số nguyên tố

    vector<long long> res;
    for (long long x = L; x <= R; x++)
        if (isPrime[x - L]) res.push_back(x);
    cout << res.size() << "\\n";
    for (size_t i = 0; i < res.size(); i++)
        cout << res[i] << (i + 1 < res.size() ? " " : "\\n");
    return 0;
}`,
      explain: 'Thời gian khoảng `O(√R + (R − L) log log R)`, bộ nhớ `O(√R + R − L)`. Chú ý tính căn bậc hai bằng số nguyên và dùng `long long` cho mọi phép nhân.',
    },
  ],
};

export default content;
