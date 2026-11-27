import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'functional-graph',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Đồ thị hàm là đồ thị có hướng mà **mỗi đỉnh có đúng một cạnh ra**, cho bởi mảng $f$: từ $v$ luôn đi sang $f[v]$. Hoán vị cho ta một đồ thị hàm, và một nhóm người mà mỗi người chuyền bóng cho đúng một người cũng vậy. Dãy số mà mỗi số $x$ sinh ra số tiếp theo $x^2 \\bmod p$, tức số dư khi chia $x^2$ cho $p$, cũng là đi trên một đồ thị hàm.',
        },
        {
          type: 'p',
          text: 'Xuất phát từ một đỉnh và cứ đi theo cạnh ra. Vì chỉ có $n$ đỉnh, sớm muộn ta sẽ gặp lại một đỉnh đã qua, rồi từ đó quay vòng mãi. Đường đi có hình chữ $\\rho$ (rho): đi hết một đoạn đuôi dài $\\mu$ thì vào một chu trình dài $\\lambda$ (trong code là `mu` và `lam`). Cả đồ thị gồm vài thành phần, mỗi thành phần có đúng một chu trình và các cây treo vào chu trình đó.',
        },
        {
          type: 'p',
          text: 'Lấy ví dụ $f = [2, 3, 4, 5, 3]$ trên các đỉnh từ 1 đến 5. Từ đỉnh 1, đường đi là $1 \\to 2 \\to 3 \\to 4 \\to 5 \\to 3 \\to \\cdots$. Đuôi gồm hai đỉnh 1, 2 nên $\\mu = 2$; chu trình là $3 \\to 4 \\to 5$ nên $\\lambda = 3$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'p',
          text: 'Để nhảy $k$ bước với $k$ tới $10^{18}$, ta dùng nhảy nhị phân (binary lifting). Gọi $\\mathit{up}[j][v]$ là đỉnh tới được sau $2^j$ bước từ $v$; khi đó $\\mathit{up}[0][v] = f[v]$ và $\\mathit{up}[j][v] = \\mathit{up}[j-1][\\mathit{up}[j-1][v]]$. Tách $k$ thành tổng các lũy thừa của 2 rồi nhảy lần lượt, mỗi truy vấn mất $O(\\log k)$. Số lần nhảy không quá số chữ số của $k$ ở hệ nhị phân, tức khoảng $\\log k$ (cơ số 2), chừng 60 với $k = 10^{18}$.',
        },
        {
          type: 'steps',
          items: [
            'Thuật toán Floyd (rùa và thỏ): xuất phát từ $x_0$, mỗi lượt rùa đi 1 bước, thỏ đi 2 bước, tới khi hai con gặp nhau. Chỗ gặp luôn nằm trên chu trình.',
            'Tìm $\\mu$: đưa rùa về $x_0$, thỏ giữ nguyên ở chỗ gặp, rồi cả hai cùng đi 1 bước mỗi lượt. Số bước tới khi gặp lại là $\\mu$, và chỗ gặp là đỉnh đầu chu trình.',
            'Tìm $\\lambda$: từ đỉnh đầu chu trình, cho thỏ đi tiếp tới khi quay về chỗ cũ. Số bước đã đi là $\\lambda$.',
            'Muốn tìm mọi chu trình của cả đồ thị, tô mỗi đỉnh một trong ba màu: chưa thăm, đang đi, đã xong. Gặp lại một đỉnh đang đi nghĩa là vừa phát hiện một chu trình mới.',
          ],
        },
        {
          type: 'table',
          headers: ['Lượt', 'Rùa', 'Thỏ'],
          rows: [
            ['0', '1', '1'],
            ['1', '2', '3'],
            ['2', '3', '5'],
            ['3', '4', '4 (gặp)'],
            ['Tìm $\\mu$, lượt 0', '1', '4'],
            ['Tìm $\\mu$, lượt 1', '2', '5'],
            ['Tìm $\\mu$, lượt 2', '3', '3 (gặp, $\\mu = 2$)'],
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
          title: 'Mẹo',
          text: 'Biết $\\mu$ và $\\lambda$ thì tính thẳng được vị trí sau $k$ bước. Nếu $k < \\mu$ thì đi từng bước; ngược lại chỉ cần đi $\\mu + ((k - \\mu) \\bmod \\lambda)$ bước. Floyd chỉ cần $O(1)$ bộ nhớ, hợp với dãy số sinh bằng công thức mà không lưu nổi.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Bảng $\\mathit{up}$ cần `LOG = 60` tầng cho $k \\le 10^{18}$, và $k$ phải là `long long`. Viết `1 << j` thay cho `1LL << j` sẽ tràn số. Bảng $60 \\times n$ số nguyên khá nặng: với $n = 2 \\cdot 10^5$ là khoảng 48 MB, cần xem giới hạn bộ nhớ.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Floyd tìm đuôi và chu trình, binary lifting nhảy k bước',
      source: `// Input: n q, dòng f[1..n], rồi q dòng "v k" (k <= 1e18)
// Output: dòng đầu "mu lambda" của đường đi từ đỉnh 1; mỗi truy vấn in đỉnh sau k bước từ v
#include <bits/stdc++.h>
using namespace std;

const int LOG = 60;  // 2^60 > 1e18

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<vector<int>> up(LOG, vector<int>(n + 1));
    for (int v = 1; v <= n; v++) cin >> up[0][v];
    auto f = [&](int v) { return up[0][v]; };

    // Floyd: rùa 1 bước, thỏ 2 bước
    int x0 = 1, t = f(x0), h = f(f(x0));
    while (t != h) { t = f(t); h = f(f(h)); }
    int mu = 0;
    t = x0;
    while (t != h) { t = f(t); h = f(h); mu++; }  // gặp ở đầu chu trình
    int lam = 1;
    h = f(t);
    while (t != h) { h = f(h); lam++; }
    cout << mu << " " << lam << "\\n";

    // Binary lifting: up[j][v] = đỉnh sau 2^j bước
    for (int j = 1; j < LOG; j++)
        for (int v = 1; v <= n; v++)
            up[j][v] = up[j - 1][up[j - 1][v]];

    while (q--) {
        int v; long long k;
        cin >> v >> k;
        for (int j = 0; j < LOG; j++)
            if (k >> j & 1LL) v = up[j][v];  // bit j bật thì nhảy 2^j bước
        cout << v << "\\n";
    }
    return 0;
}
`,
      explain:
        'Floyd chạy trong $O(\\mu + \\lambda)$ với bộ nhớ phụ $O(1)$. Dựng bảng nhảy mất $O(n \\log k)$, mỗi truy vấn mất $O(\\log k)$. Luôn dùng `long long` cho $k$ và dịch bit trên số 64 bit.',
    },
  ],
};

export default content;
