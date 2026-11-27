import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'trie',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Trie (cây tiền tố) lưu một tập xâu bằng cách gộp chung các tiền tố giống nhau. Mỗi cạnh mang một ký tự, nên đường đi từ gốc tới một nút đọc ra đúng một tiền tố. Mục lục từ điển cũng xếp như vậy: mọi từ bắt đầu bằng `"an"` đều đi chung cạnh `\'a\'` rồi cạnh `\'n\'`.',
        },
        {
          type: 'p',
          text: 'Ví dụ chèn các từ `"an"`, `"ant"`, `"and"`, `"bat"`. Gốc có hai nhánh `\'a\'` và `\'b\'`. Đoạn đường qua `\'a\'` rồi `\'n\'` dùng chung cho ba từ đầu, sau đó tách ra `\'t\'` và `\'d\'`.',
        },
        {
          type: 'p',
          text: 'Gọi $\\mathit{cnt}[u]$ là số từ đi qua nút $u$. Muốn biết có bao nhiêu từ bắt đầu bằng `"an"`, chỉ cần đi hai bước từ gốc rồi đọc $\\mathit{cnt}[u] = 3$ ở nút vừa tới.',
        },
        {
          type: 'p',
          text: '**Trie nhị phân** là trie trên các bit của số nguyên, đi từ bit cao xuống bit thấp. Mỗi nút chỉ có hai con, ứng với bit 0 và bit 1. Cấu trúc này giải nhanh bài XOR lớn nhất. XOR của hai số $a$ và $b$ ký hiệu là $a \\oplus b$, trong C++ viết `a ^ b`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            '**Cài đặt**: gọi $\\mathit{nxt}[u][c]$ là nút con của $u$ theo ký tự $c$, giá trị 0 nghĩa là chưa có. Nút gốc là 0, biến `numNodes` đếm số nút đã cấp.',
            '**Chèn**: đi từ gốc theo từng ký tự, thiếu nút thì tạo mới. Tăng $\\mathit{cnt}$ ở mỗi nút đi qua và tăng $\\mathit{endHere}$ ở nút cuối. Độ phức tạp $O(L)$, với $L$ là độ dài xâu.',
            '**Tìm và đếm tiền tố**: đi theo từng ký tự, gặp nút chưa có thì trả về 0. Đi hết xâu thì $\\mathit{endHere}$ cho biết xâu có trong tập hay không, còn $\\mathit{cnt}$ cho biết bao nhiêu xâu có tiền tố đó.',
            '**Sắp xếp từ điển**: duyệt DFS, ở mỗi nút đi các con theo thứ tự từ `\'a\'` tới `\'z\'`. Gặp nút có $\\mathit{endHere} > 0$ thì in từ.',
            '**XOR lớn nhất của một cặp**: với mỗi số $x$, đi từ bit cao xuống bit thấp. Ở mỗi bit, ưu tiên nhánh ngược bit của $x$ để bit đó của kết quả bằng 1; không có nhánh ngược thì mới đi nhánh cùng bit. So $x$ với các số đã chèn trước rồi mới chèn $x$.',
          ],
        },
        {
          type: 'table',
          headers: ['Bài', 'Chèn gì vào trie', 'Truy vấn'],
          rows: [
            ['Đếm từ có tiền tố $p$', 'Các từ', 'Đi theo $p$, đọc $\\mathit{cnt}$'],
            ['XOR lớn nhất của cặp $a[i] \\oplus a[j]$', 'Các số $a[j]$ với $j < i$', 'Tham lam theo bit ngược với $a[i]$'],
            ['XOR lớn nhất của đoạn con', 'Các tiền tố XOR $\\mathit{pre}[0..i-1]$, với $\\mathit{pre}[0] = 0$', 'Tham lam với $\\mathit{pre}[i]$, vì XOR của đoạn $(j, i]$ bằng $\\mathit{pre}[i] \\oplus \\mathit{pre}[j]$'],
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
          text: 'Số nút tối đa bằng tổng độ dài các xâu cộng 1. Với trie nhị phân, số nút tối đa là $n k + 1$, với $k$ là số bit của mỗi số. Khai báo mảng toàn cục đúng cỡ đó. Tham lam từ bit cao là đúng, vì một bit cao bằng 1 lớn hơn tổng mọi bit thấp hơn.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Mảng `nxt` kích thước $N \\times 26$ kiểu `int` tốn $104N$ byte, nên với $N = 10^6$ đã quá 100 MB. Tính bộ nhớ trước khi khai báo. Với bài XOR, phải duyệt đủ số bit cho mọi số, kể cả số nhỏ, ví dụ 30 bit cho số nhỏ hơn $2^{30}$.',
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
        'Mỗi lần chèn hoặc truy vấn tốn $O(L)$, với $L$ là độ dài xâu. Bộ nhớ là $O(26S)$, với $S$ là tổng độ dài các từ. Mảng `cnt` được tăng ở mọi nút đi qua, nên đọc ra ngay số từ có tiền tố.',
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
        'Mỗi số đi qua đúng 30 nút, nên tổng thời gian là $O(30n)$. Muốn XOR lớn nhất của đoạn con, chỉ cần thay $a[i]$ bằng tiền tố XOR và chèn sẵn số 0 trước.',
    },
  ],
};

export default content;
