import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'string-hashing',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'So sánh hai xâu dài `m` ký tự mất `O(m)`. Nếu phải so sánh rất nhiều đoạn con, ta đổi mỗi xâu thành **một con số** (giá trị băm) rồi so sánh hai số trong `O(1)`. Hai xâu bằng nhau thì chắc chắn cùng hash; hai xâu khác nhau thì hash gần như chắc chắn khác.',
        },
        {
          type: 'p',
          text: 'Hash đa thức coi xâu như một số viết ở hệ cơ số `B`: `hash(s) = s[0]·B^(m-1) + s[1]·B^(m-2) + ... + s[m-1]`, lấy dư cho một số nguyên tố lớn `M`. Ta tính hash của mọi **tiền tố**: `h[0] = 0`, `h[i+1] = h[i]·B + s[i]`. Khi đó hash của đoạn `s[l..r-1]` là `h[r] - h[l]·B^(r-l)` (lấy dư `M`), tính trong `O(1)`.',
        },
        {
          type: 'p',
          text: 'Ví dụ `s = "abab"`, `B = 31`, mã `a = 1`, `b = 2` (chưa lấy dư): `h = 0, 1, 33, 1024, 31746`. Hash đoạn `s[2..3]` là `31746 - 33·31² = 31746 - 31713 = 33`, đúng bằng hash của `"ab"` ở đầu xâu.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Chọn cơ số `B` lớn hơn số loại ký tự (ví dụ `131`) và modulo nguyên tố cỡ `10^9` (ví dụ `10^9 + 7`).',
            'Tính mảng `h[]` của tiền tố và mảng lũy thừa `pw[i] = B^i mod M` trong `O(n)`.',
            'Hash đoạn `[l, r)`: `(h[r] - h[l]·pw[r-l]) mod M`, nhớ cộng thêm `M` để không bị âm.',
            'Để giảm đụng độ, dùng **hash kép**: làm song song với hai modulo khác nhau, hai đoạn chỉ coi là bằng nhau khi cả hai cặp hash đều bằng.',
          ],
        },
        {
          type: 'table',
          headers: ['Bài toán', 'Cách dùng hash', 'Độ phức tạp'],
          rows: [
            ['So sánh 2 đoạn con', 'So hash của hai đoạn', '`O(1)` mỗi lần'],
            ['Tìm mẫu `P` trong `T`', 'So hash mọi đoạn dài `m` của `T` với hash của `P`', '`O(n + m)`'],
            ['Tiền tố chung dài nhất của 2 đoạn', 'Chặt nhị phân độ dài, kiểm tra bằng hash', '`O(log n)` mỗi lần'],
            ['Đếm xâu con phân biệt', 'Với mỗi độ dài, đưa hash các đoạn vào mảng, sắp xếp rồi đếm giá trị khác nhau', '`O(n² log n)`'],
          ],
        },
        {
          type: 'p',
          text: 'Với một modulo `M`, hai xâu khác nhau trùng hash với xác suất khoảng `n/M`. Khi so sánh tới `10^6` cặp mà chỉ dùng `M ≈ 10^9` thì khả năng gặp đụng độ đã đáng kể, vì vậy hash kép (xác suất cỡ `1/10^18`) là lựa chọn an toàn.',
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
          text: 'Mã ký tự phải khác `0` (dùng trực tiếp `s[i]` hoặc `s[i] - \'a\' + 1`), nếu không `"a"` và `"aa"` sẽ có cùng hash. Tính sẵn `pw[]` một lần, đừng gọi hàm lũy thừa trong vòng lặp.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Phép nhân hai số cỡ `10^9` phải làm trên `long long`. Không dùng tràn số tự nhiên của `unsigned long long` (mod `2^64`): có những test được dựng sẵn để làm nó đụng độ. Hiệu `h[r] - h[l]·pw` có thể âm, phải cộng `M` rồi lấy dư lại.',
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
        'Tiền xử lý `O(n + m)`, mỗi lần so sánh đoạn con `O(1)` nên tổng `O(n + m)`. Hai modulo khác nhau làm xác suất đụng độ gần như bằng 0.',
    },
  ],
};

export default content;
