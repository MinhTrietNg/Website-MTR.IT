import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'treap',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Segment tree có hình dạng cố định nên không chèn, xóa hay đảo ngược được một đoạn của dãy. **Treap ẩn khóa** (implicit treap) là cây nhị phân lưu cả dãy, duyệt trung thứ tự (con trái, nút, con phải) cho lại đúng dãy. Mỗi nút còn mang một độ ưu tiên ngẫu nhiên. Độ ưu tiên của cha không nhỏ hơn của hai con, tức cây là một heap theo độ ưu tiên.',
        },
        {
          type: 'p',
          text: 'Nút $u$ không lưu vị trí của mình mà lưu kích thước $\\mathit{sz}[u]$ của cây con gốc $u$. Vị trí được suy ra khi đi từ gốc xuống: trong cây con gốc $u$ có đúng $\\mathit{sz}[L[u]]$ phần tử đứng trước $u$, với $L[u]$ là con trái. Vì vậy chèn hay xóa một phần tử không phải đánh số lại cả dãy.',
        },
        {
          type: 'p',
          text: 'Mọi thao tác dựng từ hai phép. Phép `split(u, k)` tách cây thành cây chứa $k$ phần tử đầu và cây chứa phần còn lại. Phép `merge(a, b)` nối hai cây, mọi phần tử của $a$ đứng trước mọi phần tử của $b$. Muốn làm gì với đoạn $[l, r]$, ta tách dãy thành ba cây $A$, $B$, $C$ với $B$ đúng là đoạn $[l, r]$, xử lý gốc của $B$, rồi nối lại.',
        },
        {
          type: 'p',
          text: 'Độ ưu tiên ngẫu nhiên giữ cho cây không bị lệch. Độ cao kỳ vọng là $O(\\log n)$, ở đây $\\log n$ (cơ số 2) là số lần chia đôi $n$ cho tới khi còn 1. Với $n = 2 \\cdot 10^5$, độ cao đo được thường dưới 50, nên đệ quy trong `split` và `merge` không lo tràn stack.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Mỗi nút $u$ giữ giá trị $\\mathit{val}[u]$, độ ưu tiên $\\mathit{pri}[u]$ lấy từ `mt19937`, hai con $L[u]$, $R[u]$, kích thước $\\mathit{sz}[u]$, tổng $\\mathit{tot}[u]$ của cây con và cờ đảo $\\mathit{rev}[u]$. Nút 0 là cây rỗng với $\\mathit{sz}[0] = 0$ và $\\mathit{tot}[0] = 0$.',
            'Hàm `pull(u)` tính lại $\\mathit{sz}[u]$ và $\\mathit{tot}[u]$ từ hai con. Hàm `push(u)` xử lý cờ đảo: nếu $\\mathit{rev}[u]$ bật thì đổi chỗ hai con, lật cờ của hai con rồi tắt cờ của $u$.',
            'Hàm `split(u, k)`: gọi `push(u)` trước. Nếu $\\mathit{sz}[L[u]] < k$ thì $u$ cùng cây con trái thuộc phần đầu, ta tách tiếp cây con phải lấy $k - \\mathit{sz}[L[u]] - 1$ phần tử. Ngược lại $u$ thuộc phần sau, ta tách tiếp cây con trái lấy $k$ phần tử. Cuối cùng gọi `pull(u)`.',
            'Hàm `merge(a, b)`: nút có độ ưu tiên lớn hơn làm gốc; hai số bằng nhau (rất hiếm với `mt19937` 32 bit) thì code chọn $b$. Nếu là $a$ thì gọi `push(a)` rồi nối $R[a]$ với $b$; nếu là $b$ thì gọi `push(b)` rồi nối $a$ với $L[b]$. Cuối cùng gọi `pull` cho gốc.',
            'Thao tác trên đoạn $[l, r]$: tách $k = l - 1$ phần tử đầu ra cây $A$, rồi tách $r - l + 1$ phần tử đầu của phần còn lại ra cây $B$, phần cuối là $C$. Hỏi tổng thì đọc $\\mathit{tot}$ ở gốc của $B$; đảo đoạn thì lật cờ ở gốc của $B$. Cuối cùng gán `root = merge(merge(A, B), C)`.',
            'Chèn phần tử $x$ vào sau vị trí $k$: tách $k$ phần tử đầu rồi nối ba cây gồm phần đầu, nút mới và phần sau. Xóa vị trí $k$: tách ra ba cây với cây giữa chỉ có một nút, rồi nối hai cây còn lại. Cắt đoạn $[l, r]$ dán xuống cuối dãy: tách ba cây rồi nối theo thứ tự $A$, $C$, $B$.',
          ],
        },
        {
          type: 'p',
          text: 'Chạy tay với dãy $a = [5, 3, 8, 1]$, đảo đoạn $[2, 3]$. Bảng dưới ghi độ ưu tiên đã bốc thăm và cây ban đầu; giá trị của nút cũng dùng làm tên nút.',
        },
        {
          type: 'table',
          headers: ['Vị trí', 'Giá trị', 'Độ ưu tiên', 'Con trái', 'Con phải', 'Kích thước'],
          rows: [
            ['1', '5', '40', '—', '—', '1'],
            ['2', '3', '90', '5', '8', '4'],
            ['3', '8', '70', '—', '1', '2'],
            ['4', '1', '20', '—', '—', '1'],
          ],
        },
        {
          type: 'p',
          text: 'Gốc là nút 3 vì có độ ưu tiên 90 lớn nhất. Các bước tách và nối như sau:',
        },
        {
          type: 'list',
          items: [
            'Gọi `split(3, 1)`: con trái của gốc có kích thước $1 \\ge 1$, nên gốc thuộc phần sau và ta tách cây con trái lấy 1 phần tử. Cả nút 5 thuộc phần đầu, nên $A$ chỉ có nút 5, còn phần sau có gốc 3 với con phải là nút 8.',
            'Tách phần sau lấy 2 phần tử. Con trái của nút 3 rỗng và $0 < 2$, nên nút 3 thuộc $B$. Ta tách tiếp cây con phải (nút 8 có con phải là nút 1) lấy 1 phần tử. Kết quả $B$ là nút 3 với con phải 8, tổng 11; $C$ chỉ có nút 1.',
            'Lật cờ ở nút 3. Khi nối $A$ với $B$, nút 3 có độ ưu tiên 90 lớn hơn 40 nên làm gốc. Hàm `push(3)` đổi chỗ hai con, nên nút 8 sang trái và nút 5 nối vào bên trái nút 8.',
            'Nối tiếp với $C$: nút 1 có độ ưu tiên 20 thấp nhất nên đi xuống làm con phải của nút 3. Duyệt trung thứ tự cây mới được 5, 8, 3, 1, đúng là dãy sau khi đảo đoạn $[2, 3]$.',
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
          text: 'Mọi bài trên dãy chỉ cần viết đúng `split`, `merge`, `push`, `pull` một lần, phần còn lại là tách ba cây, sửa cây giữa, nối lại. Nút 0 làm cây rỗng với $\\mathit{sz}[0] = 0$ giúp bỏ hết các lệnh kiểm tra con rỗng khi đọc kích thước và tổng. Thêm nhãn khác như cộng đoạn thì làm giống segment tree lười: áp nhãn ở gốc của $B$, đẩy xuống trong `push`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Phải gọi `push` trước khi đọc con trái trong `split` và trước khi đi xuống trong `merge`; quên một chỗ là kích thước con trái bị đọc nhầm phía. Gọi `pull` sau mọi lần đổi con. Độ ưu tiên phải ngẫu nhiên thật, dùng `mt19937` thay cho `rand()`, vì `rand()` trên Windows chỉ trả số tới $32\\,767$ nên nhiều nút trùng độ ưu tiên. Tổng đoạn dễ vượt $2^{31}$ nên dùng `long long`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Treap ẩn khóa: đảo đoạn và tổng đoạn',
      source: `// Input: n q, dãy a[1..n] (0 <= a[i] <= 1e9); q dòng "t l r" (1 <= l <= r <= n)
//   t = 1: đảo ngược đoạn a[l..r]; t = 2: hỏi tổng a[l..r]
// Output: kết quả mỗi truy vấn loại 2
#include <bits/stdc++.h>
using namespace std;

const int MAXN = 200005;
int L[MAXN], R[MAXN], sz[MAXN], nodes = 0;  // nút 0 là cây rỗng
unsigned pri[MAXN];
long long val[MAXN], tot[MAXN];
bool rev[MAXN];  // cờ lười: cây con còn nợ một lần đảo
mt19937 rng(chrono::steady_clock::now().time_since_epoch().count());

int newNode(long long x) {
    int u = ++nodes;
    val[u] = tot[u] = x; sz[u] = 1; pri[u] = rng();
    return u;
}

// Tính lại kích thước và tổng từ hai con
void pull(int u) {
    sz[u] = sz[L[u]] + sz[R[u]] + 1;
    tot[u] = tot[L[u]] + tot[R[u]] + val[u];
}

// Đẩy cờ đảo xuống hai con (đảo không làm đổi tổng)
void push(int u) {
    if (u && rev[u]) {
        swap(L[u], R[u]);
        if (L[u]) rev[L[u]] ^= 1;
        if (R[u]) rev[R[u]] ^= 1;
        rev[u] = false;
    }
}

// Tách cây u: k phần tử đầu vào a, phần còn lại vào b
void split(int u, int k, int &a, int &b) {
    if (!u) { a = b = 0; return; }
    push(u);
    if (sz[L[u]] < k) {  // u thuộc phần đầu
        split(R[u], k - sz[L[u]] - 1, R[u], b);
        a = u;
    } else {             // u thuộc phần sau
        split(L[u], k, a, L[u]);
        b = u;
    }
    pull(u);
}

// Nối hai cây, mọi phần tử của a đứng trước mọi phần tử của b
int merge(int a, int b) {
    if (!a || !b) return a ? a : b;
    if (pri[a] > pri[b]) {
        push(a);
        R[a] = merge(R[a], b);
        pull(a);
        return a;
    }
    push(b);
    L[b] = merge(a, L[b]);
    pull(b);
    return b;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    int root = 0;
    for (int i = 1; i <= n; i++) {
        long long x;
        cin >> x;
        root = merge(root, newNode(x));  // thêm vào cuối dãy
    }
    while (q--) {
        int t, l, r;
        cin >> t >> l >> r;
        int A, B, C;
        split(root, l - 1, A, B);      // A = a[1..l-1]
        split(B, r - l + 1, B, C);     // B = a[l..r], C = a[r+1..n]
        if (t == 1) rev[B] ^= 1;       // chỉ lật cờ ở gốc của B
        else cout << tot[B] << '\\n';
        root = merge(merge(A, B), C);
    }
    return 0;
}
`,
      explain:
        'Dựng cây bằng $n$ lần nối tốn $O(n \\log n)$ kỳ vọng, mỗi truy vấn gồm hai lần tách và hai lần nối nên tốn $O(\\log n)$ kỳ vọng, bộ nhớ $O(n)$. Lệnh đảo chỉ lật cờ ở gốc của cây giữa; cờ được đẩy dần xuống trong `split` và `merge` của các truy vấn sau.',
    },
  ],
};

export default content;
