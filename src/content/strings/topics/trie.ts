import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'trie',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Trie (cây tiền tố) lưu một tập xâu bằng cách **gộp chung các tiền tố giống nhau**, giống mục lục từ điển: mọi từ bắt đầu bằng `"an"` đều đi chung đoạn đường `a → n`. Mỗi cạnh mang một ký tự, đường đi từ gốc tới một nút đọc ra đúng một tiền tố.',
        },
        {
          type: 'p',
          text: 'Ví dụ chèn `an`, `ant`, `and`, `bat`: gốc có hai nhánh `a` và `b`. Nhánh `a → n` dùng chung cho cả ba từ đầu, sau đó tách ra `t` và `d`. Nếu mỗi nút lưu `cnt` = số từ đi qua nó, thì "có bao nhiêu từ bắt đầu bằng `an`?" chỉ cần đi 2 bước và đọc `cnt = 3`.',
        },
        {
          type: 'p',
          text: '**Trie nhị phân** là trie trên các bit của số nguyên (từ bit cao xuống bit thấp), mỗi nút chỉ có hai con `0` và `1`. Nó giải nhanh bài XOR lớn nhất.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Cài bằng mảng: `nxt[u][c]` là nút con của `u` theo ký tự `c` (`0` nghĩa là chưa có), nút gốc là `0`, biến `numNodes` đếm số nút đã cấp.',
            '**Chèn** xâu: đi từ gốc theo từng ký tự, thiếu nút thì tạo mới, tăng `cnt` ở mỗi nút đi qua và tăng `endHere` ở nút cuối. Độ phức tạp `O(độ dài)`.',
            '**Tìm / đếm tiền tố**: đi theo từng ký tự, gặp nút chưa có thì trả về `0`; đi hết thì `endHere` cho biết xâu có trong tập không, `cnt` cho biết bao nhiêu xâu có tiền tố đó.',
            '**Sắp xếp từ điển**: duyệt DFS, ở mỗi nút đi các con theo thứ tự `a` tới `z`, gặp `endHere > 0` thì in từ.',
            '**XOR lớn nhất của một cặp**: với mỗi số `x`, đi từ bit cao xuống, ở mỗi bit ưu tiên nhánh **ngược bit** của `x` (cho bit `1` trong kết quả), không có mới đi nhánh cùng bit. So `x` với các số đã chèn trước rồi mới chèn `x`.',
          ],
        },
        {
          type: 'table',
          headers: ['Bài', 'Chèn gì vào trie', 'Truy vấn'],
          rows: [
            ['Đếm từ có tiền tố `p`', 'Các từ', 'Đi theo `p`, đọc `cnt`'],
            ['XOR lớn nhất của cặp `a[i] ^ a[j]`', 'Các số `a[j]`, `j < i`', 'Tham lam bit ngược với `a[i]`'],
            ['XOR lớn nhất của đoạn con', 'Các tiền tố XOR `pre[0..i-1]` (có `pre[0] = 0`)', 'Tham lam với `pre[i]`, vì XOR đoạn `(j, i]` bằng `pre[i] ^ pre[j]`'],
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
          text: 'Số nút tối đa bằng **tổng độ dài các xâu + 1**; với trie nhị phân là `n · số bit + 1`. Khai báo mảng toàn cục đúng cỡ đó. Tham lam từ bit cao đúng vì một bit cao bằng `1` lớn hơn tổng mọi bit thấp hơn.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Mảng `nxt[N][26]` kiểu `int` tốn `104·N` byte, với `N = 10^6` đã quá 100MB: hãy tính bộ nhớ trước. Với bài XOR, phải duyệt **đủ số bit** (ví dụ 30 bit cho số `< 2^30`) cho mọi số, kể cả số nhỏ.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Trie xâu: đếm số từ có tiền tố cho trước',
      source: `// Input: n q; n dòng tiếp là các từ (chữ thường, tổng độ dài <= 2e5);
//        q dòng tiếp, mỗi dòng một xâu p. Output: số từ có tiền tố p.
#include <bits/stdc++.h>
using namespace std;

const int MAXN = 200005;
int nxt[MAXN][26], cnt[MAXN], endHere[MAXN];
int numNodes = 1; // nút 0 là gốc

void insertWord(const string &s) {
    int u = 0;
    for (char ch : s) {
        int c = ch - 'a';
        if (!nxt[u][c]) nxt[u][c] = numNodes++; // thiếu thì tạo nút mới
        u = nxt[u][c];
        cnt[u]++; // thêm một từ đi qua nút u
    }
    endHere[u]++;
}

int countPrefix(const string &p) {
    int u = 0;
    for (char ch : p) {
        int c = ch - 'a';
        if (!nxt[u][c]) return 0;
        u = nxt[u][c];
    }
    return cnt[u];
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    for (int i = 0; i < n; i++) {
        string s;
        cin >> s;
        insertWord(s);
    }
    while (q--) {
        string p;
        cin >> p;
        cout << countPrefix(p) << "\\n";
    }
    return 0;
}
`,
      explain:
        'Mỗi lần chèn hoặc truy vấn tốn `O(độ dài xâu)`, bộ nhớ `O(26 · tổng độ dài)`. Mảng `cnt` tăng ở mọi nút đi qua nên đọc ra ngay số từ có tiền tố.',
    },
    {
      title: 'Trie nhị phân: XOR lớn nhất của một cặp số',
      source: `// Input: n, sau đó n số nguyên 0 <= a[i] < 2^30 (n >= 2)
// Output: giá trị lớn nhất của a[i] XOR a[j] với i khác j
#include <bits/stdc++.h>
using namespace std;

const int LOG = 30;
const int MAXNODE = 100005 * LOG + 5;
int ch[MAXNODE][2];
int numNodes = 1; // nút 0 là gốc

void insertNum(int x) {
    int u = 0;
    for (int b = LOG - 1; b >= 0; b--) {
        int bit = (x >> b) & 1;
        if (!ch[u][bit]) ch[u][bit] = numNodes++;
        u = ch[u][bit];
    }
}

int maxXor(int x) {
    int u = 0, res = 0;
    for (int b = LOG - 1; b >= 0; b--) {
        int bit = (x >> b) & 1;
        if (ch[u][bit ^ 1]) { // ưu tiên nhánh ngược bit để bit b của kết quả là 1
            res |= 1 << b;
            u = ch[u][bit ^ 1];
        } else {
            u = ch[u][bit];
        }
    }
    return res;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    int ans = 0;
    for (int i = 0; i < n; i++) {
        int x;
        cin >> x;
        if (i > 0) ans = max(ans, maxXor(x)); // so với các số đứng trước
        insertNum(x);
    }
    cout << ans << "\\n";
    return 0;
}
`,
      explain:
        'Mỗi số đi qua đúng 30 nút nên tổng `O(n · 30)`. Muốn XOR lớn nhất của đoạn con, chỉ cần thay `a[i]` bằng tiền tố XOR và chèn sẵn số `0` trước.',
    },
  ],
};

export default content;
