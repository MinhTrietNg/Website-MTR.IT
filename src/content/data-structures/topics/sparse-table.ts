import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'sparse-table',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Cho mảng $a$ gồm $n$ số không thay đổi và $q$ câu hỏi, mỗi câu hỏi giá trị nhỏ nhất trên đoạn $[l, r]$. Duyệt từng đoạn tốn $O(n)$ mỗi câu, quá chậm khi $n$ và $q$ tới $10^5$.',
        },
        {
          type: 'p',
          text: 'Sparse table chuẩn bị trước đáp án cho mọi đoạn có độ dài là lũy thừa của 2. Gọi $\\mathit{st}[k][i]$ là giá trị nhỏ nhất của đoạn bắt đầu ở $i$ và dài $2^k$. Đoạn dài $2^k$ gồm hai đoạn dài $2^{k-1}$ ghép lại, nên:',
        },
        {
          type: 'math',
          tex: '\\begin{aligned} \\mathit{st}[k][i] = \\min\\bigl(&\\mathit{st}[k-1][i],\\\\ &\\mathit{st}[k-1][i + 2^{k-1}]\\bigr) \\end{aligned}',
          caption: 'Dựng bảng từ hai nửa',
        },
        {
          type: 'p',
          text: 'Khi hỏi đoạn $[l, r]$ có độ dài $\\mathit{len} = r - l + 1$, lấy $k$ lớn nhất có $2^k \\le \\mathit{len}$. Hai đoạn $[l, l + 2^k - 1]$ và $[r - 2^k + 1, r]$ phủ kín $[l, r]$ và có thể chồng lên nhau. Một phần tử được xét hai lần thì giá trị nhỏ nhất vẫn không đổi, nên đáp án là:',
        },
        {
          type: 'math',
          tex: '\\min(\\mathit{st}[k][l], \\mathit{st}[k][r - 2^k + 1])',
          caption: 'Trả lời một truy vấn',
        },
        {
          type: 'p',
          text: 'Chỉ cần đọc hai ô của bảng, nên mỗi truy vấn tốn $O(1)$. Đổi lại, bảng có khoảng $\\log n$ hàng, mỗi hàng $n$ ô. Ở đây $\\log n$ xấp xỉ số mũ $k$ lớn nhất có $2^k \\le n$, cỡ 17 khi $n = 10^5$.',
        },
        {
          type: 'p',
          text: 'Ví dụ $a = (5, 2, 4, 7, 1, 3)$, đánh số từ 0. Đoạn $[1, 4]$ dài 4 nên $k = 2$, đáp án là $\\min(\\mathit{st}[2][1], \\mathit{st}[2][1]) = 1$, tức số nhỏ nhất trong 2, 4, 7, 1. Đoạn $[0, 2]$ dài 3 nên $k = 1$, đáp án là $\\min(\\mathit{st}[1][0], \\mathit{st}[1][1]) = \\min(2, 2) = 2$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Tính trước mảng $\\mathit{lg}$ bằng hai câu lệnh `lg[1] = 0` và `lg[x] = lg[x / 2] + 1` với $x$ từ 2 đến $n$. Khi đó $\\mathit{lg}[x]$ là số mũ $k$ lớn nhất có $2^k \\le x$.',
            'Khởi tạo $\\mathit{st}[0][i] = a[i]$ cho các đoạn dài 1.',
            'Cho $k$ tăng dần từ 1 chừng nào $2^k \\le n$. Với mọi $i$ có $i + 2^k \\le n$, tính $\\mathit{st}[k][i]$ theo công thức dựng bảng ở trên. Tổng thời gian là $O(n \\log n)$.',
            'Truy vấn $[l, r]$: lấy $k = \\mathit{lg}[r - l + 1]$, trả về $\\min(\\mathit{st}[k][l], \\mathit{st}[k][r - 2^k + 1])$.',
          ],
        },
        {
          type: 'table',
          headers: ['$k$ (độ dài $2^k$)', '$i = 0$', '1', '2', '3', '4', '5'],
          rows: [
            ['0 (dài 1)', '5', '2', '4', '7', '1', '3'],
            ['1 (dài 2)', '2', '2', '4', '1', '1', '—'],
            ['2 (dài 4)', '2', '1', '1', '—', '—', '—'],
          ],
        },
        {
          type: 'table',
          headers: ['Phép toán', 'Dùng được $O(1)$?', 'Lý do'],
          rows: [
            ['min, max, ƯCLN, AND, OR', 'Có', 'Lấy trùng phần tử không làm sai kết quả'],
            ['Tổng, tích, XOR', 'Không', 'Phần chồng nhau bị tính hai lần; phải tách đoạn, mất $O(\\log n)$'],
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
          title: 'Khi nào chọn sparse table',
          text: 'Chọn sparse table khi mảng không đổi và số truy vấn lớn, cỡ $10^6$, vì truy vấn $O(1)$ nhanh hơn segment tree. Tính sẵn mảng `lg`, không gọi `log2`, vì hàm này dùng số thực nên dễ sai. Bảng cần `LOG = 17` khi $n \\le 10^5$ và `LOG = 20` khi $n \\le 10^6$.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Sparse table **không hỗ trợ cập nhật**: đổi một phần tử phải xây lại cả bảng. Không dùng mẹo hai đoạn chồng nhau cho phép tính tổng. Cẩn thận chỉ số ngoài mảng, chỉ tính $\\mathit{st}[k][i]$ khi $i + 2^k \\le n$.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Sparse table: min trên đoạn',
      source: `#include <bits/stdc++.h>
using namespace std;

// Input: n q, dãy a[0..n-1], rồi q dòng "l r" (0-indexed, l <= r)
// Output: min của a[l..r] cho mỗi truy vấn
const int MAXN = 100005;
const int LOG = 17; // 2^17 > 10^5
int st[LOG][MAXN];
int lg[MAXN];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    for (int i = 0; i < n; i++) cin >> st[0][i];

    lg[1] = 0;
    for (int x = 2; x <= n; x++) lg[x] = lg[x / 2] + 1;

    // st[k][i] = min của đoạn dài 2^k bắt đầu tại i
    for (int k = 1; (1 << k) <= n; k++)
        for (int i = 0; i + (1 << k) <= n; i++)
            st[k][i] = min(st[k - 1][i], st[k - 1][i + (1 << (k - 1))]);

    while (q--) {
        int l, r;
        cin >> l >> r;
        int k = lg[r - l + 1];
        // hai đoạn dài 2^k chồng nhau phủ kín [l, r]
        cout << min(st[k][l], st[k][r - (1 << k) + 1]) << "\\n";
    }
    return 0;
}
`,
      explain:
        'Tiền xử lý tốn $O(n \\log n)$ thời gian và bộ nhớ, mỗi truy vấn tốn $O(1)$. Muốn tìm max hay ƯCLN, chỉ cần thay hàm `min` ở cả hai chỗ.',
    },
  ],
};

export default content;
