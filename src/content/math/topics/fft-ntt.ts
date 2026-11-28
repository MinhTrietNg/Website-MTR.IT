import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'fft-ntt',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Cho đa thức $A$ có $n$ hệ số $a[0], a[1], \\dots, a[n-1]$ và đa thức $B$ có $m$ hệ số $b[0], \\dots, b[m-1]$. Tích $C = A \\cdot B$ có $n + m - 1$ hệ số, trong đó:',
        },
        {
          type: 'math',
          tex: 'c[k] = \\sum_{i + j = k} a[i] \\cdot b[j]',
          caption: 'Hệ số thứ k của tích hai đa thức',
        },
        {
          type: 'p',
          text: 'Dấu tổng ở trên lấy trên mọi cặp chỉ số $i$, $j$ có $i + j = k$. Tính thẳng theo công thức mất $O(n m)$, không chạy nổi khi $n = m = 2 \\cdot 10^5$.',
        },
        {
          type: 'p',
          text: 'Đổi cách biểu diễn đa thức. Một đa thức bậc nhỏ hơn $N$ được xác định duy nhất bởi giá trị của nó tại $N$ điểm khác nhau. Biết $A(x)$ và $B(x)$ tại $N$ điểm thì $C(x) = A(x) \\cdot B(x)$ tại các điểm đó chỉ tốn $N$ phép nhân. Phần khó là tính $N$ giá trị (biến đổi thuận) và dựng lại hệ số từ giá trị (biến đổi ngược) nhanh hơn $O(N^2)$.',
        },
        {
          type: 'p',
          text: 'Các điểm được chọn là $1, \\omega, \\omega^2, \\dots, \\omega^{N-1}$, với $\\omega$ là một **căn nguyên thủy bậc $N$ của đơn vị**: $\\omega^N = 1$ và $\\omega^k \\ne 1$ khi $0 < k < N$. FFT lấy $\\omega$ là số phức nên có sai số làm tròn. NTT làm cùng việc theo modulo số nguyên tố $p = 998\\,244\\,353$, mọi phép tính đều là số nguyên nên kết quả chính xác.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'p',
          text: 'Tách $A$ thành phần hệ số chẵn $A_0$ và phần hệ số lẻ $A_1$, tức $A(x) = A_0(x^2) + x A_1(x^2)$. Vì $\\omega^{N/2} = -1$ nên với $k$ từ 0 đến $N/2 - 1$:',
        },
        {
          type: 'math',
          tex: '\\begin{aligned} A(\\omega^k) &= A_0(\\omega^{2k}) + \\omega^k A_1(\\omega^{2k}) \\\\ A(\\omega^{k + N/2}) &= A_0(\\omega^{2k}) - \\omega^k A_1(\\omega^{2k}) \\end{aligned}',
          caption: 'Phép cánh bướm',
        },
        {
          type: 'p',
          text: 'Số $\\omega^2$ là căn nguyên thủy bậc $N/2$, nên $A_0$ và $A_1$ là hai bài toán cùng dạng với cỡ một nửa. Mỗi tầng tốn $O(N)$ và có $\\log_2 N$ tầng, ở đây $\\log_2 N$ là số mũ $t$ với $N = 2^t$. Tổng cộng mất $O(N \\log N)$.',
        },
        {
          type: 'p',
          text: 'Theo modulo $p$, ký hiệu $x \\bmod p$ là số dư khi chia $x$ cho $p$. Ta có $p - 1 = 119 \\cdot 2^{23}$ và $g = 3$ là căn nguyên thủy modulo $p$, nghĩa là các lũy thừa của 3 cho đủ mọi số dư từ 1 đến $p - 1$. Với $N$ là lũy thừa của 2 không quá $2^{23}$, số $\\omega = g^{(p-1)/N} \\bmod p$ là căn nguyên thủy bậc $N$ của đơn vị theo modulo $p$.',
        },
        {
          type: 'steps',
          items: [
            'Chọn $N$ là lũy thừa của 2 nhỏ nhất với $N \\ge n + m - 1$. Thêm số 0 vào cuối hai dãy cho đủ $N$ phần tử.',
            'Đảo bit: đổi chỗ phần tử ở chỉ số $i$ với phần tử ở chỉ số $\\operatorname{rev}(i)$, số có $\\log_2 N$ bit của $i$ viết theo thứ tự ngược. Với $N = 8$, thứ tự chỉ số mới là 0, 4, 2, 6, 1, 5, 3, 7.',
            'Cánh bướm: với độ dài khối $\\mathit{len}$ lần lượt bằng $2, 4, \\dots, N$, đặt $w = g^{(p-1)/\\mathit{len}} \\bmod p$. Trong mỗi khối, với $k$ từ 0 đến $\\mathit{len}/2 - 1$, lấy $u$ là phần tử thứ $k$ và $v$ là phần tử thứ $k + \\mathit{len}/2$ nhân $w^k$. Ghi lại hai phần tử đó thành $(u + v) \\bmod p$ và $(u - v) \\bmod p$.',
            'Nhân từng cặp: phần tử thứ $k$ của dãy kết quả là tích phần tử thứ $k$ của hai dãy đã biến đổi, lấy modulo $p$.',
            'Biến đổi ngược: chạy lại bước 2 và 3 với $w^{-1}$ thay cho $w$, rồi nhân mọi phần tử với $N^{-1}$. Nghịch đảo tính bằng $x^{p-2} \\bmod p$ theo định lý Fermat nhỏ.',
          ],
        },
        {
          type: 'p',
          text: 'Để số nhỏ, bảng dưới chạy tay với $p = 17 = 2^4 + 1$, $g = 3$ và $N = 4$, nên $\\omega = 3^4 \\bmod 17 = 13$. Ta nhân $A(x) = 1 + 2x$ với $B(x) = 3 + 4x$.',
        },
        {
          type: 'table',
          headers: ['Đại lượng', '$k = 0$', '$k = 1$', '$k = 2$', '$k = 3$'],
          rows: [
            ['$\\omega^k \\bmod 17$', '1', '13', '16', '4'],
            ['$A(\\omega^k) \\bmod 17$', '3', '10', '16', '9'],
            ['$B(\\omega^k) \\bmod 17$', '7', '4', '16', '2'],
            ['$C(\\omega^k) \\bmod 17$', '4', '6', '1', '1'],
          ],
        },
        {
          type: 'p',
          text: 'Biến đổi ngược dùng $\\omega^{-1} = 4$ và $N^{-1} = 13$, vì $4 \\cdot 13 = 52$ chia 17 dư 1. Kết quả là các hệ số $3, 10, 8, 0$, đúng với $(1 + 2x)(3 + 4x) = 3 + 10x + 8x^2$.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'list',
          items: [
            '**Đếm cách tạo tổng**: gọi $f[v]$, $h[v]$ là số phần tử bằng $v$ của tập thứ nhất và tập thứ hai. Lấy chúng làm hệ số của $x^v$ trong hai đa thức $F$ và $H$. Hệ số của $x^s$ trong $F \\cdot H$ là số cặp có tổng bằng $s$.',
            '**Nhân số lớn**: mỗi chữ số là một hệ số, nhân hai đa thức rồi xử lý nhớ từ hàng đơn vị lên. Hai số có tới $10^6$ chữ số thì mỗi hệ số không quá $81 \\cdot 10^6 < p$, nên NTT cho đúng giá trị thật.',
            '**Tổng tích theo độ lệch**: đảo ngược một dãy rồi nhân thì hệ số thứ $k$ là tổng các tích của hai phần tử ứng với cùng một độ lệch.',
          ],
        },
        {
          type: 'p',
          text: 'FFT số thực làm đúng các bước trên với $\\omega$ là số phức kiểu `double`, rồi làm tròn kết quả bằng `llround`. Sai số tăng theo $N$ và độ lớn của hệ số. Kinh nghiệm thường dùng là khi mỗi hệ số của tích không vượt quá cỡ $10^{14}$ thì làm tròn vẫn ra đúng. Lớn hơn thì nên dùng NTT.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo cài đặt',
          text: 'Viết sẵn hàm `ntt(a, invert)` dùng chung cho cả hai chiều. Bình phương một đa thức chỉ cần biến đổi thuận một lần. Đặt `MOD` bằng `998244353`, căn nguyên thủy $g = 3$. Giới hạn $N \\le 2^{23}$ đủ cho mọi bài có $n + m$ tới $8 \\cdot 10^6$.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'NTT chỉ cho hệ số modulo $p$, mà đếm cặp với $n = m = 2 \\cdot 10^5$ có hệ số tới $4 \\cdot 10^{10} > p$. Khi đó chạy NTT với hai modulo $998\\,244\\,353$ và $469\\,762\\,049$ rồi ghép bằng định lý thặng dư Trung Hoa, hoặc dùng FFT số thực. Chọn $N < n + m - 1$ làm các hệ số cao cộng vòng vào hệ số thấp. Quên nhân $N^{-1}$ sau biến đổi ngược cũng làm sai mọi hệ số.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Nhân hai đa thức bằng NTT modulo 998244353',
      source: `// Input: dòng 1 là n m (1 <= n, m <= 5e5)
//        dòng 2 có n số a[0..n-1], dòng 3 có m số b[0..m-1] (0 <= a[i], b[j] < MOD)
// Output: n + m - 1 hệ số c[k] = tổng a[i] * b[j] với i + j = k, lấy mod 998244353
#include <bits/stdc++.h>
using namespace std;
typedef long long ll;
const ll MOD = 998244353, G = 3; // MOD = 119 * 2^23 + 1, G là căn nguyên thủy

ll power(ll a, ll e) {
    ll r = 1;
    a %= MOD;
    while (e > 0) {
        if (e & 1) r = r * a % MOD;
        a = a * a % MOD;
        e >>= 1;
    }
    return r;
}

void ntt(vector<ll> &a, bool invert) {
    int N = a.size();
    for (int i = 1, j = 0; i < N; i++) { // đảo bit: j = rev(i)
        int bit = N >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) swap(a[i], a[j]);
    }
    for (int len = 2; len <= N; len <<= 1) {
        ll w = power(G, (MOD - 1) / len); // căn bậc len của đơn vị
        if (invert) w = power(w, MOD - 2);
        for (int i = 0; i < N; i += len) {
            ll wk = 1;
            for (int k = 0; k < len / 2; k++) { // cánh bướm
                ll u = a[i + k], v = a[i + k + len / 2] * wk % MOD;
                a[i + k] = (u + v) % MOD;
                a[i + k + len / 2] = (u - v + MOD) % MOD;
                wk = wk * w % MOD;
            }
        }
    }
    if (invert) {
        ll invN = power(N, MOD - 2);
        for (ll &x : a) x = x * invN % MOD;
    }
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    vector<ll> a(n), b(m);
    for (ll &x : a) cin >> x;
    for (ll &x : b) cin >> x;
    int N = 1;
    while (N < n + m - 1) N <<= 1; // lũy thừa của 2 đủ chứa tích
    a.resize(N);
    b.resize(N);
    ntt(a, false);
    ntt(b, false);
    for (int i = 0; i < N; i++) a[i] = a[i] * b[i] % MOD; // nhân từng điểm
    ntt(a, true);
    for (int k = 0; k < n + m - 1; k++) cout << a[k] << (k + 1 < n + m - 1 ? ' ' : '\\n');
    return 0;
}`,
      explain:
        'Độ phức tạp $O(N \\log N)$ thời gian và $O(N)$ bộ nhớ, với $N < 2(n + m)$ là lũy thừa của 2 nhỏ nhất không dưới $n + m - 1$. Mỗi tầng cánh bướm tính lại $w$ bằng lũy thừa nhanh, chỉ thêm $O(\\log p)$ phép tính cho mỗi tầng.',
    },
  ],
};

export default content;
