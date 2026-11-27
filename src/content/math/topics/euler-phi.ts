import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'euler-phi',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Hàm phi Euler** $\\varphi(n)$ đếm số các số $k$ từ 1 đến $n$ mà $\\gcd(k, n) = 1$, tức ƯCLN của $k$ và $n$ bằng 1. Ví dụ $\\varphi(12) = 4$ vì chỉ có 1, 5, 7, 11 nguyên tố cùng nhau với 12.',
        },
        {
          type: 'p',
          text: 'Phân tích $n = p_1^{a_1} p_2^{a_2} \\cdots p_r^{a_r}$, với $p_1, \\dots, p_r$ là các ước nguyên tố khác nhau của $n$. Khi đó:',
        },
        {
          type: 'math',
          tex: '\\varphi(n) = n \\prod_{p \\mid n} \\left(1 - \\frac{1}{p}\\right)',
          caption: 'Công thức hàm phi Euler',
        },
        {
          type: 'p',
          text: 'Dấu tích lấy trên mọi ước nguyên tố $p$ của $n$, với $p \\mid n$ nghĩa là $n$ chia hết cho $p$. Mỗi thừa số $1 - 1/p$ bỏ đi phần các bội của $p$. Với $12 = 2^2 \\cdot 3$ ta có $\\varphi(12) = 12 \\cdot 1/2 \\cdot 2/3 = 4$. Riêng số nguyên tố $p$ có $\\varphi(p) = p - 1$.',
        },
        {
          type: 'p',
          text: '**Định lý Euler**: nếu $\\gcd(a, m) = 1$ thì $a^{\\varphi(m)} \\equiv 1 \\pmod{m}$. Ở đây $u \\equiv v \\pmod{m}$ nghĩa là $u$ và $v$ có cùng số dư khi chia cho $m$. Hệ quả dưới đây giúp rút gọn số mũ lớn, với $x \\bmod m$ là số dư khi chia $x$ cho $m$:',
        },
        {
          type: 'math',
          tex: 'a^b \\equiv a^{b \\bmod \\varphi(m)} \\pmod{m}',
          caption: 'Rút gọn số mũ khi a và m nguyên tố cùng nhau',
        },
        {
          type: 'p',
          text: 'Ví dụ tính $3^{100} \\bmod 10$: $\\varphi(10) = 4$ và $100 \\bmod 4 = 0$, nên kết quả là $3^0 = 1$. Định lý Fermat nhỏ là trường hợp riêng khi $m$ nguyên tố.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'list',
          items: [
            '**Tính một giá trị $\\varphi(n)$**: đặt `res = n`. Thử các $p$ từ 2 tới $\\sqrt{n}$; nếu $p \\mid n$ thì chia $n$ cho $p$ tới khi hết chia được và gán `res -= res / p`. Nếu cuối cùng $n > 1$ thì $n$ còn lại là một ước nguyên tố nữa, gán `res -= res / n`. Độ phức tạp $O(\\sqrt{n})$.',
            '**Sàng phi cho mọi số từ 1 đến $n$**: khởi tạo $\\varphi[i] = i$ (trong code là mảng `phi`). Với mỗi $i$ mà $\\varphi[i] = i$, tức $i$ nguyên tố, duyệt mọi bội $j$ của $i$ và gán `phi[j] -= phi[j] / i`. Độ phức tạp $O(n \\log \\log n)$, tức lấy logarit cơ số 2 hai lần: khi $n = 10^6$ thì $\\log n \\approx 20$, còn $\\log \\log n$ chỉ khoảng 4.',
            '**Đếm cặp nguyên tố cùng nhau**: số cặp $1 \\le a < b \\le n$ có $\\gcd(a, b) = 1$ bằng $\\varphi(2) + \\varphi(3) + \\cdots + \\varphi(n)$, vì với mỗi $b$ có đúng $\\varphi(b)$ giá trị $a < b$ hợp lệ.',
          ],
        },
        {
          type: 'p',
          text: 'Giá trị $\\varphi(n)$ với một số $n$ nhỏ:',
        },
        {
          type: 'table',
          headers: ['$n$', '$\\varphi(n)$'],
          rows: [
            ['1', '1'],
            ['2', '1'],
            ['3', '2'],
            ['4', '2'],
            ['5', '4'],
            ['6', '2'],
            ['7', '6'],
            ['8', '4'],
            ['9', '6'],
            ['10', '4'],
            ['12', '4'],
          ],
        },
        {
          type: 'p',
          text: 'Với $n = 6$, số cặp là $1 + 2 + 2 + 4 + 2 = 11$. Kiểm tra lại: có $\\binom{6}{2} = 15$ cách chọn hai số từ 6 số, bỏ 4 cặp $(2, 4)$, $(2, 6)$, $(3, 6)$, $(4, 6)$, còn 11.',
        },
        {
          type: 'callout',
          tone: 'info',
          title: 'Mở rộng VOI: hàm Möbius',
          text: 'Hàm Möbius cho $\\mu(1) = 1$; $\\mu(n) = 0$ nếu $n$ chia hết cho bình phương một số nguyên tố; còn lại $\\mu(n) = (-1)^k$ với $k$ là số ước nguyên tố của $n$. Tổng các $\\mu(d)$ trên mọi ước $d$ của $n$ bằng 1 khi $n = 1$ và bằng 0 khi $n > 1$, nên điều kiện ƯCLN bằng 1 đổi được thành tổng theo $\\mu$. Số cặp có thứ tự $(a, b)$ trong $[1, n]$ có ƯCLN bằng 1 là tổng của $\\mu(d) \\lfloor n/d \\rfloor^2$ với $d$ từ 1 đến $n$, trong đó $\\lfloor n/d \\rfloor$ là phần nguyên của $n/d$. Kỹ thuật này gọi là **nghịch đảo Möbius**; với $n = 6$, tổng trên bằng $36 - 9 - 4 - 1 + 1 = 23$.',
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
          text: 'Luôn viết `res -= res / p`, tức chia trước rồi trừ, để mọi bước đều là số nguyên. Tổng các $\\varphi(i)$ với $i$ tới $10^6$ cỡ $3 \\cdot 10^{11}$ nên phải cộng bằng `long long`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Rút gọn số mũ theo $b \\bmod \\varphi(m)$ chỉ đúng khi $\\gcd(a, m) = 1$. Nếu không chắc $a$ và $m$ nguyên tố cùng nhau thì dùng dạng mở rộng: khi $b \\ge \\log_2 m$, ta có $a^b \\equiv a^{(b \\bmod \\varphi(m)) + \\varphi(m)} \\pmod{m}$. Đừng quên ước nguyên tố $n > 1$ còn sót lại sau vòng lặp tới $\\sqrt{n}$.',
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
      explain:
        'Sàng chạy trong $O(n \\log \\log n)$, bộ nhớ $O(n)$. Điều kiện `phi[i] == i` chỉ đúng với số nguyên tố, vì mọi hợp số đã bị giảm trước khi tới lượt.',
    },
  ],
};

export default content;
