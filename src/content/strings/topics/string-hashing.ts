import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'string-hashing',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'So sánh trực tiếp hai xâu dài $m$ mất $O(m)$. Khi phải so sánh nhiều đoạn con, ta đổi mỗi xâu thành một con số gọi là **giá trị băm** (hash), rồi so hai số trong $O(1)$. Hai xâu bằng nhau thì luôn cùng hash. Hai xâu khác nhau thì hiếm khi trùng hash.',
        },
        {
          type: 'p',
          text: 'Hash đa thức coi xâu như một số viết trong hệ cơ số $B$, rồi lấy số dư khi chia cho một số nguyên tố lớn $M$. Số dư khi chia $x$ cho $M$ ký hiệu là $x \\bmod M$. Với xâu $s$ dài $m$:',
        },
        {
          type: 'math',
          tex: '\\operatorname{hash}(s) = \\left(\\sum_{i=0}^{m-1} s[i] \\cdot B^{m-1-i}\\right) \\bmod M',
          caption: 'Hash đa thức của xâu s',
        },
        {
          type: 'p',
          text: 'Dấu tổng (chữ sigma lớn) trong công thức nghĩa là cộng các số hạng khi $i$ chạy từ 0 đến $m - 1$, tức $s[0] \\cdot B^{m-1} + s[1] \\cdot B^{m-2} + \\cdots + s[m-1]$.',
        },
        {
          type: 'p',
          text: 'Ta tính hash của mọi tiền tố: $h[0] = 0$ và $h[i+1] = (h[i] \\cdot B + s[i]) \\bmod M$. Khi đó hash của đoạn $s[l..r-1]$ tính được trong $O(1)$:',
        },
        {
          type: 'math',
          tex: '\\operatorname{hash}(s[l..r-1]) = (h[r] - h[l] \\cdot B^{r-l}) \\bmod M',
          caption: 'Hash của một đoạn con',
        },
        {
          type: 'p',
          text: 'Ví dụ với xâu `"abab"` và $B = 31$, mã của `\'a\'` là 1, mã của `\'b\'` là 2, chưa lấy dư. Mảng $h$ lần lượt là $0, 1, 33, 1024, 31\\,746$. Hash của đoạn $s[2..3]$ là $31\\,746 - 33 \\cdot 31^2 = 31\\,746 - 31\\,713 = 33$. Kết quả bằng hash của `"ab"` ở đầu xâu.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Chọn cơ số $B$ lớn hơn số loại ký tự, ví dụ 131. Chọn modulo $M$ là số nguyên tố cỡ $10^9$, ví dụ $10^9 + 7$.',
            'Tính mảng $h$ của các tiền tố và mảng lũy thừa $\\mathit{pw}[i] = B^i \\bmod M$ trong $O(n)$.',
            'Hash của đoạn $[l, r)$, tức các vị trí từ $l$ đến $r - 1$, là $(h[r] - h[l] \\cdot \\mathit{pw}[r-l]) \\bmod M$. Hiệu trong ngoặc có thể âm tới khoảng $-M^2$, nên cộng $M$ một lần là chưa đủ. Cách đúng là lấy dư, cộng $M$, rồi lấy dư lần nữa: `((h[r] - h[l] * pw[r - l]) % M + M) % M`, với `h` và `pw` đã được lấy dư nên tích vẫn vừa `long long`.',
            'Để giảm đụng độ, dùng **hash kép**: tính song song với hai modulo khác nhau. Hai đoạn chỉ được coi là bằng nhau khi cả hai cặp hash đều bằng.',
          ],
        },
        {
          type: 'table',
          headers: ['Bài toán', 'Cách dùng hash', 'Độ phức tạp'],
          rows: [
            ['So sánh hai đoạn con', 'So hash của hai đoạn', '$O(1)$ mỗi lần'],
            ['Tìm mẫu $P$ trong $T$', 'So hash của mọi đoạn dài $m$ trong $T$ với hash của $P$', '$O(n + m)$'],
            ['Tiền tố chung dài nhất của hai đoạn', 'Chặt nhị phân độ dài, kiểm tra bằng hash', '$O(\\log n)$ mỗi lần'],
            ['Đếm xâu con phân biệt', 'Với mỗi độ dài, đưa hash các đoạn vào mảng, sắp xếp rồi đếm giá trị khác nhau', '$O(n^2 \\log n)$'],
          ],
        },
        {
          type: 'p',
          text: 'Trong bảng, $\\log n$ là số mũ $k$ có $2^k = n$, khoảng 20 khi $n = 10^6$.',
        },
        {
          type: 'p',
          text: 'Với một modulo $M$, hai xâu khác nhau trùng hash với xác suất khoảng $n/M$. Khi so sánh tới $10^6$ cặp mà chỉ dùng $M \\approx 10^9$, khả năng gặp đụng độ đã đáng kể. Hash kép đưa xác suất đụng độ xuống cỡ $10^{-18}$, nên an toàn hơn.',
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
          text: 'Mã ký tự phải khác 0, ví dụ dùng trực tiếp `s[i]` hoặc `s[i] - \'a\' + 1`. Nếu mã bằng 0 thì `"a"` và `"aa"` có cùng hash. Tính sẵn mảng $\\mathit{pw}$ một lần, không gọi hàm lũy thừa trong vòng lặp.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Phép nhân hai số cỡ $10^9$ phải làm trên `long long`. Không dùng tràn số tự nhiên của `unsigned long long`, tức lấy dư cho $2^{64}$, vì có những test được dựng sẵn để làm cách này đụng độ. Hiệu $h[r] - h[l] \\cdot \\mathit{pw}[r-l]$ có thể âm, phải lấy dư, cộng $M$ rồi lấy dư lại như hàm `get` trong code mẫu.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Tìm mọi vị trí xuất hiện của mẫu bằng hash kép',
      source: `// Input: dòng 1 là xâu T, dòng 2 là xâu P (không chứa dấu cách)
// Output: số lần P xuất hiện trong T, rồi các vị trí bắt đầu (đánh số từ 1)
#include <bits/stdc++.h>
using namespace std;
typedef long long ll;

const ll BASE = 131;

struct Hasher {
    ll mod;
    vector<ll> h, pw;
    Hasher(const string &s, ll m) : mod(m), h(s.size() + 1, 0), pw(s.size() + 1, 1) {
        for (size_t i = 0; i < s.size(); i++) {
            h[i + 1] = (h[i] * BASE + s[i]) % mod; // hash tiền tố
            pw[i + 1] = pw[i] * BASE % mod;
        }
    }
    // hash của đoạn [l, r) trong O(1)
    ll get(int l, int r) const {
        return ((h[r] - h[l] * pw[r - l]) % mod + mod) % mod;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string T, P;
    cin >> T >> P;
    int n = T.size(), m = P.size();
    if (m > n) {
        cout << 0 << "\\n";
        return 0;
    }
    const ll M1 = 1000000007, M2 = 1000000009;
    Hasher t1(T, M1), t2(T, M2), p1(P, M1), p2(P, M2);
    ll hp1 = p1.get(0, m), hp2 = p2.get(0, m);

    vector<int> pos;
    for (int i = 0; i + m <= n; i++) {
        // hash kép: phải khớp cả hai modulo
        if (t1.get(i, i + m) == hp1 && t2.get(i, i + m) == hp2) pos.push_back(i + 1);
    }
    cout << pos.size() << "\\n";
    for (size_t i = 0; i < pos.size(); i++) cout << pos[i] << " \\n"[i + 1 == pos.size()];
    return 0;
}
`,
      explain:
        'Tiền xử lý mất $O(n + m)$, mỗi lần so sánh đoạn con mất $O(1)$, nên tổng thời gian là $O(n + m)$. Hai modulo khác nhau làm xác suất đụng độ gần như bằng 0.',
    },
  ],
};

export default content;
