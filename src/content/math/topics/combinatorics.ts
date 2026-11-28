import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'combinatorics',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Tổ hợp là môn đếm số cách mà không phải liệt kê từng cách. Có hai quy tắc nền tảng:',
        },
        {
          type: 'list',
          items: [
            '**Quy tắc cộng**: một việc có $A$ cách làm theo kiểu thứ nhất hoặc $B$ cách làm theo kiểu thứ hai, không cách nào trùng nhau, thì có $A + B$ cách. Đi học bằng 3 tuyến xe buýt hoặc 2 tuyến tàu thì có $3 + 2 = 5$ cách.',
            '**Quy tắc nhân**: một việc gồm bước 1 có $A$ cách rồi bước 2 có $B$ cách thì có $A \\cdot B$ cách. Có 3 áo và 4 quần thì có $3 \\cdot 4 = 12$ bộ đồ.',
          ],
        },
        {
          type: 'p',
          text: 'Từ quy tắc nhân ta có ba công thức quen thuộc, viết bằng giai thừa. Ký hiệu $n!$, đọc là $n$ giai thừa, là tích $1 \\cdot 2 \\cdots n$, quy ước $0! = 1$.',
        },
        {
          type: 'p',
          text: 'Số cách chọn $k$ người có thứ tự từ $n$ người ký hiệu là $A_n^k$. Số cách chọn không quan tâm thứ tự ký hiệu là $\\binom{n}{k}$ (SGK viết $C_n^k$). Bảng dưới lấy ví dụ với 4 học sinh An, Bình, Chi, Dũng, tức $n = 4$.',
        },
        {
          type: 'table',
          headers: ['Tên', 'Công thức', 'Ví dụ', 'Ý nghĩa'],
          rows: [
            ['Hoán vị $P_n$', '$n!$', '$4! = 24$', 'Xếp $n$ người thành một hàng'],
            ['Chỉnh hợp $A_n^k$', '$n!/(n-k)!$', '$A_4^2 = 4 \\cdot 3 = 12$', 'Chọn $k$ người có thứ tự (lớp trưởng, lớp phó)'],
            ['Tổ hợp $\\binom{n}{k}$', '$n!/(k!\\,(n-k)!)$', '$\\binom{4}{2} = 12/2 = 6$', 'Chọn $k$ người không thứ tự (một nhóm trực nhật)'],
          ],
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'p',
          text: 'Giai thừa tăng nhanh, còn phép chia thì không lấy dư từng bước được. Với $n \\le 5000$, ta tính số dư khi chia $\\binom{n}{k}$ cho $m$, ký hiệu $\\binom{n}{k} \\bmod m$, chỉ bằng phép cộng nhờ **tam giác Pascal**. Trong code mẫu $m = 10^9 + 7$, là hằng `MOD`:',
        },
        {
          type: 'math',
          tex: '\\binom{n}{k} = \\binom{n-1}{k-1} + \\binom{n-1}{k}',
          caption: 'Công thức tam giác Pascal',
        },
        {
          type: 'p',
          text: 'Lý do: xét người cuối cùng. Nếu người đó được chọn thì còn phải chọn $k - 1$ trong $n - 1$ người kia. Nếu người đó không được chọn thì phải chọn đủ $k$ trong $n - 1$ người kia.',
        },
        {
          type: 'steps',
          items: [
            'Gán `C[i][0] = 1` với mọi $i$, vì chọn 0 người chỉ có 1 cách.',
            'Với $i$ từ 1 đến $n$ và $j$ từ 1 đến $i$, tính `C[i][j] = (C[i-1][j-1] + C[i-1][j]) % MOD`.',
            'Ô nằm ngoài tam giác, tức $j > i$, bằng 0. Thời gian và bộ nhớ đều là $O(n^2)$.',
          ],
        },
        {
          type: 'table',
          headers: ['$n$', 'Hàng $n$ của tam giác Pascal'],
          rows: [
            ['0', '1'],
            ['1', '1 1'],
            ['2', '1 2 1'],
            ['3', '1 3 3 1'],
            ['4', '1 4 6 4 1'],
            ['5', '1 5 10 10 5 1'],
          ],
        },
        {
          type: 'p',
          text: 'Mỗi số bằng tổng hai số ngay trên nó, ví dụ số 6 ở hàng $n = 4$ bằng $3 + 3$. Khi $n$ tới $10^6$ thì bảng quá lớn. Bài nghịch đảo modulo chỉ cách tính $\\binom{n}{k}$ trong $O(1)$ mỗi truy vấn bằng giai thừa, sau khi tiền xử lý giai thừa trong $O(n)$.',
        },
      ],
    },
    {
      heading: 'Nâng cao: định lý Lucas',
      blocks: [
        {
          type: 'p',
          text: 'Khi modulo là số nguyên tố nhỏ $p$ còn $n$ rất lớn, ví dụ $p \\le 1000$ và $n \\le 10^{18}$, cả hai cách trên đều không dùng được. Bảng Pascal cỡ $n \\times n$ quá lớn. Cách dùng giai thừa cũng hỏng, vì $n!$ chia hết cho $p$ khi $n \\ge p$ nên không có nghịch đảo. **Định lý Lucas** đưa bài về các tổ hợp có hai số đều nhỏ hơn $p$.',
        },
        {
          type: 'p',
          text: 'Viết $n$ và $k$ trong hệ cơ số $p$, gọi $n_i$, $k_i$ là chữ số ở vị trí $i$, thêm chữ số 0 ở đầu nếu cần. Khi đó:',
        },
        {
          type: 'math',
          tex: '\\binom{n}{k} \\equiv \\prod_{i} \\binom{n_i}{k_i} \\pmod{p}',
          caption: 'Định lý Lucas',
        },
        {
          type: 'p',
          text: 'Ký hiệu $u \\equiv v \\pmod{p}$ nghĩa là $u$ và $v$ có cùng số dư khi chia cho $p$. Quy ước $\\binom{n_i}{k_i} = 0$ khi $k_i > n_i$, nên chỉ cần một chữ số như vậy là kết quả bằng 0. Mọi $n_i$, $k_i$ đều nhỏ hơn $p$, nên chỉ cần tam giác Pascal modulo $p$ cỡ $p \\times p$.',
        },
        {
          type: 'list',
          items: [
            'Tính $\\binom{7}{2} \\bmod 5$: $7 = 12_5$ và $2 = 02_5$, nên kết quả là $\\binom{1}{0} \\cdot \\binom{2}{2} = 1$. Kiểm tra: $\\binom{7}{2} = 21 = 4 \\cdot 5 + 1$.',
            'Tính $\\binom{10}{3} \\bmod 3$: $10 = 101_3$ và $3 = 010_3$. Chữ số ở giữa có $k_1 = 1 > n_1 = 0$, nên kết quả là 0. Kiểm tra: $\\binom{10}{3} = 120 = 3 \\cdot 40$.',
          ],
        },
        {
          type: 'p',
          text: 'Chỉ cần Lucas khi $p$ nhỏ và $n \\ge p$. Với $p = 10^9 + 7$ và $n \\le 10^6$ thì $n < p$, cách dùng giai thừa ở bài nghịch đảo modulo đã đủ. Khi $p$ tới cỡ $10^6$, bảng $p \\times p$ quá lớn; thay bảng bằng giai thừa và nghịch đảo giai thừa theo modulo $p$, dùng được vì mọi $n_i < p$.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Nhận dạng nhanh',
          text: 'Tự hỏi: có quan tâm thứ tự không? Có thì dùng chỉnh hợp, không thì dùng tổ hợp. Nhớ thêm $\\binom{n}{k} = \\binom{n}{n-k}$.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Bảng `int C[5001][5001]` tốn khoảng 100 MB, nên cần xem giới hạn bộ nhớ của đề. Nếu chỉ cần một hàng thì dùng mảng một chiều và duyệt $j$ từ lớn về nhỏ. Không tính $n!$ rồi chia, vì giai thừa tràn `long long` từ $21!$.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Tam giác Pascal, trả lời nhiều truy vấn tổ hợp modulo 10⁹ + 7',
      source: `// Input: q, tiếp theo q dòng "n k" (0 <= n <= 5000, k >= 0)
// Output: C(n, k) mod 1e9+7 cho từng truy vấn (bằng 0 nếu k > n)
#include <bits/stdc++.h>
using namespace std;

const int MOD = 1e9 + 7;
const int N = 5001;
int C[N][N];  // khoảng 100 MB, biến toàn cục nên được gán sẵn 0

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    for (int i = 0; i < N; i++) {
        C[i][0] = 1;
        for (int j = 1; j <= i; j++) {
            // chọn hoặc không chọn phần tử thứ i
            C[i][j] = (C[i - 1][j - 1] + C[i - 1][j]) % MOD;
        }
    }
    int q;
    cin >> q;
    while (q--) {
        int n, k;
        cin >> n >> k;
        if (k < 0 || k > n) cout << 0 << '\\n';
        else cout << C[n][k] << '\\n';
    }
    return 0;
}
`,
      explain:
        'Tiền xử lý mất $O(N^2)$ với $N$ là cỡ bảng, sau đó mỗi truy vấn chạy trong $O(1)$. Tổng hai số nhỏ hơn $10^9 + 7$ vẫn vừa kiểu `int`, vì nhỏ hơn $2{,}1 \\cdot 10^9$. Nếu đổi sang modulo lớn hơn thì phải dùng `long long`.',
    },
    {
      title: 'Định lý Lucas: tổ hợp modulo số nguyên tố nhỏ',
      source: `// Input: n k p (0 <= n, k <= 1e18; p nguyên tố, p <= 1000)
// Output: C(n, k) mod p (bằng 0 nếu k > n)
#include <bits/stdc++.h>
using namespace std;
typedef long long ll;

int p;
vector<vector<int>> C; // tam giác Pascal modulo p, cỡ p x p

ll lucas(ll n, ll k) {
    ll res = 1;
    while (n > 0 || k > 0) {
        int ni = n % p, ki = k % p; // chữ số thấp nhất trong cơ số p
        if (ki > ni) return 0;      // C(ni, ki) = 0
        res = res * C[ni][ki] % p;
        n /= p;
        k /= p;
    }
    return res;
}

int main() {
    ll n, k;
    cin >> n >> k >> p;
    C.assign(p, vector<int>(p, 0));
    for (int i = 0; i < p; i++) {
        C[i][0] = 1;
        for (int j = 1; j <= i; j++)
            C[i][j] = (C[i - 1][j - 1] + C[i - 1][j]) % p;
    }
    cout << lucas(n, k) << "\\n";
    return 0;
}
`,
      explain:
        'Dựng bảng mất $O(p^2)$, mỗi lần gọi `lucas` mất $O(\\log_p n)$ vì mỗi vòng bỏ đi một chữ số cơ số $p$. Khi $k > n$, luôn có một chữ số mà $k_i > n_i$, nên hàm tự trả về 0.',
    },
  ],
};

export default content;
