import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'spf-sieve',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Sàng Eratosthenes chỉ cho biết một số có nguyên tố hay không. Ta lưu thêm $\\mathit{spf}[x]$ là **ước nguyên tố nhỏ nhất** của $x$. Khi đó mọi số $x \\le 10^7$ phân tích được thành thừa số nguyên tố bằng cách chia $x$ cho $\\mathit{spf}[x]$ liên tục tới khi còn 1.',
        },
        {
          type: 'p',
          text: 'Mỗi lần chia, $x$ giảm ít nhất một nửa nên chỉ mất $O(\\log x)$ bước. Số bước không vượt quá $\\log x$ (cơ số 2), tức tối đa 23 bước với $x \\le 10^7$.',
        },
        {
          type: 'p',
          text: 'Lấy $x = 360$: vì $\\mathit{spf}[360] = 2$ nên chia liên tiếp cho 2 được 180, 90, 45. Tiếp theo $\\mathit{spf}[45] = 3$, chia cho 3 được 15 rồi 5. Cuối cùng $\\mathit{spf}[5] = 5$, chia còn 1. Vậy $360 = 2^3 \\cdot 3^2 \\cdot 5$.',
        },
        {
          type: 'p',
          text: 'Khi cần các số nguyên tố trong đoạn $[L, R]$ với $R$ tới $10^{12}$ nhưng $R - L \\le 10^6$, ta không sàng nổi từ 1 tới $R$. Mọi hợp số $x \\le R$ đều có một ước nguyên tố không vượt quá $\\sqrt{R} \\le 10^6$. Vì vậy chỉ cần sàng các số nguyên tố tới $\\sqrt{R}$, rồi dùng chúng gạch bội trên riêng đoạn $[L, R]$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'p',
          text: '**Sàng tuyến tính** tính $\\mathit{spf}$ của mọi số từ 2 đến $n$ trong $O(n)$:',
        },
        {
          type: 'steps',
          items: [
            'Duyệt $i$ từ 2 đến $n$. Nếu $\\mathit{spf}[i] = 0$ thì $i$ là số nguyên tố, nên $\\mathit{spf}[i] = i$; thêm $i$ vào danh sách $\\mathit{primes}$.',
            'Với mỗi $p$ trong $\\mathit{primes}$ theo thứ tự tăng dần, chừng nào $p \\le \\mathit{spf}[i]$ và $i p \\le n$, ta có $\\mathit{spf}[i p] = p$. Mỗi hợp số được gán đúng một lần, nên tổng thời gian là $O(n)$.',
          ],
        },
        {
          type: 'table',
          headers: ['$x$', '$\\mathit{spf}[x]$'],
          rows: [
            ['2', '2'],
            ['3', '3'],
            ['4', '2'],
            ['5', '5'],
            ['6', '2'],
            ['7', '7'],
            ['8', '2'],
            ['9', '3'],
            ['10', '2'],
            ['11', '11'],
            ['12', '2'],
          ],
        },
        {
          type: 'p',
          text: '**Sàng trên đoạn** tìm các số nguyên tố trong $[L, R]$:',
        },
        {
          type: 'steps',
          items: [
            'Sàng thường các số nguyên tố tới $\\sqrt{R}$. Tạo mảng `isPrime` dài $R - L + 1$, mọi phần tử ban đầu là `true`.',
            'Với mỗi số nguyên tố $p$, gạch các bội $j$ của $p$ từ $\\max(p^2,\\ \\lceil L/p \\rceil \\cdot p)$ tới $R$: gán `isPrime[j - L] = false`. Ở đây $\\lceil x \\rceil$ là số nguyên nhỏ nhất không nhỏ hơn $x$, tức làm tròn lên.',
            'Nếu $L = 1$ thì loại số 1, vì 1 không phải số nguyên tố.',
          ],
        },
        {
          type: 'table',
          headers: ['Cách', 'Thời gian', 'Bộ nhớ', 'Dùng khi'],
          rows: [
            ['Sàng Eratosthenes thường', '$O(n \\log \\log n)$', '$O(n)$', 'Chỉ cần kiểm tra nguyên tố'],
            ['Sàng tuyến tính và $\\mathit{spf}$', '$O(n)$', '$O(n)$ số `int`', 'Phân tích nhiều số $x \\le 10^7$'],
            ['Sàng trên đoạn', '$O(\\sqrt{R} + (R - L) \\log \\log R)$', '$O(\\sqrt{R} + R - L)$', '$R$ tới $10^{12}$, đoạn ngắn'],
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
          text: 'Mảng `spf` tới $10^7$ dùng kiểu `int`, tốn khoảng 40 MB. Nếu giới hạn bộ nhớ chặt, khai báo mảng toàn cục và tránh `vector<long long>`. Trong sàng đoạn, số $j$ được lưu ở ô `isPrime[j - L]`, nên mảng chỉ dài $R - L + 1$.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Trong sàng đoạn, $p^2$ và $\\lceil L/p \\rceil \\cdot p$ phải tính bằng `long long`. Bắt đầu gạch từ $\\max(p^2, \\dots)$ để không gạch nhầm chính $p$ khi $p$ nằm trong đoạn. Quên xử lý $L = 1$ thì số 1 bị đếm là số nguyên tố.',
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
      explain:
        'Sàng mất $O(n)$, mỗi truy vấn phân tích trong $O(\\log x)$. Code chỉ sàng tới giá trị lớn nhất trong các truy vấn để tiết kiệm thời gian.',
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
      explain:
        'Thời gian khoảng $O(\\sqrt{R} + (R - L) \\log \\log R)$, bộ nhớ $O(\\sqrt{R} + R - L)$. Căn bậc hai phải tính bằng số nguyên (code chỉnh lại kết quả của `sqrtl`), và mọi phép nhân dùng `long long`.',
    },
  ],
};

export default content;
