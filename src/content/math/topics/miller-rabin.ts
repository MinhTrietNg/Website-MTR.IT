import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'miller-rabin',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Chia thử xét mọi ước tới $\\sqrt{n}$. Với $n = 10^{18}$, đó là $10^9$ phép chia cho một số, quá chậm. Sàng cần mảng cỡ giá trị lớn nhất, nên chỉ dùng được khi các số tới khoảng $10^7$. Số tới $10^{18}$ cần hai công cụ khác: thuật toán Miller-Rabin kiểm tra $n$ có nguyên tố không, thuật toán Pollard rho tìm một ước của hợp số $n$.',
        },
        {
          type: 'p',
          text: 'Theo định lý Fermat nhỏ, nếu $n$ nguyên tố và $a$ không chia hết cho $n$ thì $a^{n-1} \\equiv 1 \\pmod{n}$. Chiều ngược lại sai: $561 = 3 \\cdot 11 \\cdot 17$ là hợp số nhưng thỏa đẳng thức này với mọi $a$ nguyên tố cùng nhau với 561. Số như vậy gọi là số Carmichael.',
        },
        {
          type: 'p',
          text: 'Thuật toán Miller-Rabin dùng thêm một tính chất: khi $n$ nguyên tố, phương trình $x^2 \\equiv 1 \\pmod{n}$ chỉ có hai nghiệm $x \\equiv 1$ và $x \\equiv -1$. Viết $n - 1 = 2^s \\cdot d$ với $d$ lẻ. Xét dãy $a^d, a^{2d}, a^{4d}, \\dots, a^{2^s d}$ theo modulo $n$, mỗi số là bình phương của số trước.',
        },
        {
          type: 'p',
          text: 'Nếu $n$ nguyên tố, số cuối của dãy bằng 1. Khi đó dãy hoặc bắt đầu bằng 1, hoặc có $n - 1$ đứng ngay trước số 1 đầu tiên. Vậy $n$ nguyên tố thì mọi $a$ trong đoạn $[1, n - 1]$ thỏa một trong hai điều kiện sau:',
        },
        {
          type: 'list',
          items: [
            '$a^d \\equiv 1 \\pmod{n}$;',
            '$a^{2^r d} \\equiv -1 \\pmod{n}$ với một $r$ nào đó, $0 \\le r \\le s - 1$.',
          ],
        },
        {
          type: 'p',
          text: 'Nếu cả hai điều kiện đều sai thì $a$ là **bằng chứng** và $n$ chắc chắn là hợp số. Một hợp số có thể vượt qua vài cơ số. Tuy vậy, người ta đã kiểm chứng bằng máy tính rằng 12 cơ số 2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37 không bỏ sót hợp số nào nhỏ hơn $2^{64} \\approx 1{,}8 \\cdot 10^{19}$. Với bộ cơ số cố định này, kết luận luôn đúng chứ không phải đúng với xác suất cao.',
        },
        {
          type: 'p',
          text: 'Pollard rho tìm ước của hợp số $n$. Gọi $p$ là ước nguyên tố nhỏ nhất của $n$, chưa biết, nên $p \\le \\sqrt{n} \\le 10^9$. Xét dãy $x_{i+1} = (x_i^2 + c) \\bmod n$. Theo modulo $p$, dãy chỉ nhận $p$ giá trị nên sớm muộn sẽ lặp rồi chạy vòng, đường đi có hình chữ $\\rho$.',
        },
        {
          type: 'p',
          text: 'Coi dãy như ngẫu nhiên thì theo nghịch lý ngày sinh, lần lặp đầu tiên đến sau khoảng $\\sqrt{p} \\le n^{1/4}$ bước, tức cỡ $3 \\cdot 10^4$ bước khi $n = 10^{18}$. Đây là ước lượng theo kinh nghiệm, chưa có chứng minh chặt.',
        },
        {
          type: 'p',
          text: 'Khi $x_i \\equiv x_j \\pmod{p}$ thì $p$ chia hết $x_i - x_j$, nên $\\gcd(\\lvert x_i - x_j \\rvert, n)$ là một bội của $p$ và là ước của $n$. Ta không biết $p$ nhưng vẫn lấy được ước đó qua $\\gcd$. Muốn tìm chỗ lặp mà không lưu cả dãy, dùng **chu trình Floyd**. Mỗi lượt, rùa $x$ đi 1 bước và thỏ $y$ đi 2 bước; khi cả hai đã vào vòng, thỏ đuổi kịp rùa.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            '**Miller-Rabin.** Nếu $n < 2$ thì $n$ không nguyên tố. Nếu $n$ chia hết cho một cơ số $q$ trong 12 cơ số thì $n$ nguyên tố khi và chỉ khi $n = q$.',
            'Tách $n - 1 = 2^s \\cdot d$ bằng cách chia 2 tới khi $d$ lẻ.',
            'Với mỗi cơ số $a$: tính $x = a^d \\bmod n$ bằng lũy thừa nhanh. Nếu $x = 1$ hoặc $x = n - 1$ thì $n$ qua cơ số này. Ngược lại bình phương $x$ tối đa $s - 1$ lần; gặp $n - 1$ thì qua, không gặp thì $n$ là hợp số.',
            'Qua đủ 12 cơ số thì $n$ nguyên tố. Mỗi cơ số tốn $O(\\log n)$ phép nhân modulo. Tích hai số dưới $10^{18}$ tới $10^{36}$, nên nhân qua `__int128`.',
            '**Pollard rho.** Chia thử các số nhỏ hơn 1000 trước. Phần còn lại nếu nguyên tố theo Miller-Rabin thì ghi nhận luôn.',
            'Chọn ngẫu nhiên $c$ và $x_0$, đặt rùa và thỏ cùng ở $x_0$. Mỗi lượt rùa đi 1 bước, thỏ đi 2 bước, rồi tính $g = \\gcd(\\lvert x - y \\rvert, n)$. Nếu $g = 1$ thì đi tiếp; nếu $1 < g < n$ thì $g$ là một ước; nếu $g = n$ thì đổi $c$ và làm lại.',
            'Có ước $g$ thì phân tích đệ quy hai phần $g$ và $n / g$.',
          ],
        },
        {
          type: 'p',
          text: 'Bảng dưới chạy Miller-Rabin cho $n = 561$, cơ số $a = 2$. Ta có $560 = 2^4 \\cdot 35$, nên $s = 4$ và $d = 35$. Mỗi hàng là bình phương của hàng trên, lấy modulo 561.',
        },
        {
          type: 'table',
          headers: ['$r$', '$2^{2^r \\cdot 35} \\bmod 561$', 'Ghi chú'],
          rows: [
            ['0', '263', 'Khác 1 và 560: bình phương tiếp'],
            ['1', '166', 'Khác 560'],
            ['2', '67', 'Khác 560'],
            ['3', '1', 'Ra 1 mà chưa gặp 560: 561 là hợp số'],
            ['4', '1', 'Đây là $2^{560}$, nên phép thử Fermat vẫn qua'],
          ],
        },
        {
          type: 'p',
          text: 'Hàng 3 cho $67^2 \\equiv 1 \\pmod{561}$ mà 67 khác $\\pm 1$, điều không thể xảy ra khi 561 nguyên tố. So sánh với số nguyên tố 97: $96 = 2^5 \\cdot 3$ và dãy với $a = 2$ là 8, 64, 22, 96, nên gặp $n - 1 = 96$ ở $r = 3$ và 97 qua cơ số 2.',
        },
        {
          type: 'p',
          text: 'Bảng dưới chạy Pollard rho cho $n = 8051$ với $c = 1$, $x_0 = 2$. Cột $x_i$ là rùa, cột $x_{2i}$ là thỏ.',
        },
        {
          type: 'table',
          headers: ['$i$', '$x_i$', '$x_{2i}$', '$\\lvert x_i - x_{2i} \\rvert$', '$\\gcd$ với 8051'],
          rows: [
            ['1', '5', '26', '21', '1'],
            ['2', '26', '7474', '7448', '1'],
            ['3', '677', '871', '194', '97'],
          ],
        },
        {
          type: 'p',
          text: 'Ở $i = 3$, cả 677 và 871 cùng dư 95 khi chia cho 97, nên $\\gcd$ lộ ra ước 97. Vậy $8051 = 83 \\cdot 97$.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'list',
          items: [
            'Giá trị tới khoảng $10^7$ và nhiều truy vấn: sàng ước nguyên tố nhỏ nhất, mỗi lần phân tích $O(\\log n)$.',
            'Vài số tới $10^{12}$: chia thử tới $\\sqrt{n} \\le 10^6$ là đủ nhanh.',
            'Số tới $10^{18}$, hoặc nhiều số tới $10^{12}$: Miller-Rabin, thêm Pollard rho nếu cần phân tích. Chỉ hỏi nguyên tố hay không thì một mình Miller-Rabin là đủ.',
            'Bài đếm ước của $n \\le 10^{18}$: chia thử tới $n^{1/3} = 10^6$. Phần còn lại $m$ chỉ có thể là 1, một số nguyên tố $p$, $p^2$, hoặc tích $p q$ của hai số nguyên tố khác nhau. Miller-Rabin và phép khai căn nguyên phân biệt được bốn trường hợp mà không cần Pollard rho.',
          ],
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo cài đặt',
          text: 'Hàm $\\gcd$ tốn khoảng $O(\\log n)$, đắt hơn một bước của dãy. Nhân dồn 64 hiệu $\\lvert x - y \\rvert$ theo modulo $n$ rồi mới lấy $\\gcd$ một lần. Nếu tích cho $g = n$ thì quay về đầu khối và đi lại từng bước. Biến thể Brent giữ một điểm mốc và dời mốc sau 1, 2, 4, 8 bước, gọi hàm $f$ ít hơn Floyd.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Với $n$ cỡ $10^{18}$, `a * b % n` bằng `long long` bị tràn; phải nhân qua `__int128`, và kiểu này không đọc ghi bằng `cin`, `cout` được. Bộ 4 cơ số 2, 3, 5, 7 sai ở hợp số $3\\,215\\,031\\,751$, nên không đủ cho $10^{18}$. Quên xét $n$ chia hết cho cơ số thì $n = 2$ hay $n = 3$ bị báo là hợp số. Gọi Pollard rho với $n$ nguyên tố thì vòng lặp không bao giờ dừng.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Phân tích thừa số nguyên tố số tới 10¹⁸',
      source: `// Input: q, sau đó q số n (2 <= n <= 1e18), mỗi số một dòng
// Output: với mỗi n, các thừa số nguyên tố theo thứ tự tăng, kể cả lặp
#include <bits/stdc++.h>
using namespace std;
typedef unsigned long long ull;
typedef __int128 i128;

ull mulmod(ull a, ull b, ull m) { return (ull)((i128)a * b % m); }

ull powmod(ull a, ull e, ull m) {
    ull r = 1;
    a %= m;
    while (e > 0) {
        if (e & 1) r = mulmod(r, a, m);
        a = mulmod(a, a, m);
        e >>= 1;
    }
    return r;
}

// Miller-Rabin tất định cho mọi n < 2^64
bool isPrime(ull n) {
    if (n < 2) return false;
    const ull bases[] = {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37};
    for (ull p : bases)
        if (n % p == 0) return n == p;
    ull d = n - 1;
    int s = 0;
    while (d % 2 == 0) d /= 2, s++; // n - 1 = 2^s * d, d lẻ
    for (ull a : bases) {
        ull x = powmod(a, d, n);
        if (x == 1 || x == n - 1) continue;
        bool ok = false;
        for (int r = 1; r < s && !ok; r++) {
            x = mulmod(x, x, n);
            if (x == n - 1) ok = true;
        }
        if (!ok) return false; // a là bằng chứng: n là hợp số
    }
    return true;
}

mt19937_64 rng(chrono::steady_clock::now().time_since_epoch().count());

// Trả về một ước thật sự của n (n là hợp số lẻ)
ull rho(ull n) {
    while (true) {
        ull c = rng() % (n - 1) + 1, x = rng() % n, y = x, g = 1;
        auto f = [&](ull v) { return (mulmod(v, v, n) + c) % n; };
        ull xs = x, ys = y;
        while (g == 1) {
            xs = x, ys = y; // lưu để lùi lại nếu cả khối cho g = n
            ull prod = 1;
            for (int i = 0; i < 64; i++) {
                x = f(x), y = f(f(y)); // rùa đi 1 bước, thỏ đi 2 bước
                prod = mulmod(prod, x > y ? x - y : y - x, n);
            }
            g = __gcd(prod, n); // gộp 64 lần gcd thành 1 lần
        }
        if (g == n) { // đi lại từng bước của khối cuối
            x = xs, y = ys, g = 1;
            while (g == 1) {
                x = f(x), y = f(f(y));
                g = __gcd(x > y ? x - y : y - x, n);
            }
        }
        if (g != n) return g; // g = n: đổi c rồi thử lại
    }
}

void factor(ull n, vector<ull> &res) {
    if (n == 1) return;
    if (isPrime(n)) { res.push_back(n); return; }
    ull d = rho(n);
    factor(d, res);
    factor(n / d, res);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int q;
    cin >> q;
    while (q--) {
        ull n;
        cin >> n;
        vector<ull> res;
        for (ull p = 2; p < 1000; p++) // chia thử ước nhỏ trước
            while (n % p == 0) res.push_back(p), n /= p;
        factor(n, res);
        sort(res.begin(), res.end());
        for (size_t i = 0; i < res.size(); i++)
            cout << res[i] << (i + 1 < res.size() ? ' ' : '\\n');
    }
    return 0;
}`,
      explain:
        'Mỗi lần gọi `isPrime` tốn $O(12 \\log n)$ phép nhân modulo. Mỗi lần tách một ước, Pollard rho cần khoảng $O(n^{1/4})$ bước theo ước lượng xác suất, tức vài chục nghìn bước khi $n = 10^{18}$. Chia thử 1000 số đầu giúp Pollard rho không phải gặp $n$ chẵn hay ước quá nhỏ.',
    },
  ],
};

export default content;
