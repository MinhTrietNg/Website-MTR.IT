import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'functional-graph',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Đồ thị hàm là đồ thị có hướng mà **mỗi đỉnh có đúng một cạnh ra**, cho bởi mảng `f`: từ `v` luôn đi sang `f[v]`. Ví dụ: hoán vị, "mỗi người chuyền bóng cho đúng một người", hay dãy `x → x² mod p`.',
        },
        {
          type: 'p',
          text: 'Đi mãi từ một đỉnh, vì chỉ có `n` đỉnh nên sớm muộn sẽ lặp lại, rồi quay vòng mãi. Đường đi có hình chữ **ρ (rho)**: một **đuôi** dài `μ` rồi một **chu trình** dài `λ`. Cả đồ thị gồm vài thành phần, mỗi thành phần có đúng một chu trình, các cây treo vào chu trình đó.',
        },
        {
          type: 'p',
          text: 'Ví dụ: `f = [2, 3, 4, 5, 3]` (đỉnh 1..5). Từ 1: `1 → 2 → 3 → 4 → 5 → 3 → ...`. Đuôi là `1, 2` nên `μ = 2`; chu trình `3 → 4 → 5` nên `λ = 3`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'p',
          text: '**Nhảy `k` bước** (k tới `10^18`) bằng binary lifting: `up[0][v] = f[v]`, `up[j][v] = up[j-1][ up[j-1][v] ]`. Tách `k` thành các lũy thừa của 2 và nhảy lần lượt: `O(log k)` mỗi truy vấn.',
        },
        {
          type: 'steps',
          items: [
            '**Floyd (rùa và thỏ)**: rùa đi 1 bước, thỏ đi 2 bước mỗi lượt, bắt đầu từ `x0`, đến khi gặp nhau. Chỗ gặp chắc chắn nằm trên chu trình.',
            'Tìm `μ`: đưa rùa về `x0`, thỏ giữ nguyên chỗ gặp; cả hai cùng đi 1 bước. Số bước đến khi gặp lại là `μ`, chỗ gặp là đỉnh đầu chu trình.',
            'Tìm `λ`: từ đỉnh đầu chu trình, cho thỏ đi tiếp đến khi quay về. Số bước là `λ`.',
            'Muốn tìm mọi chu trình của cả đồ thị: tô màu 3 trạng thái (chưa thăm, đang đi, xong); gặp lại đỉnh "đang đi" là phát hiện một chu trình mới.',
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
            ['Tìm μ: 0', '1', '4'],
            ['Tìm μ: 1', '2', '5'],
            ['Tìm μ: 2', '3', '3 (gặp, μ = 2)'],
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
          text: 'Biết `μ`, `λ` thì vị trí sau `k` bước tính thẳng: nếu `k < μ` thì đi tay, ngược lại chỉ cần đi `μ + (k - μ) mod λ` bước. Floyd chỉ cần bộ nhớ `O(1)`, hợp với dãy số sinh bằng công thức không lưu nổi.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Bảng `up` cần `LOG = 60` tầng cho `k ≤ 10^18`, và `k` phải là `long long`; viết `1 << j` thay vì `1LL << j` sẽ tràn. Bảng `60 × n` số nguyên khá nặng: với `n = 2·10^5` là khoảng 48 MB, cần xem giới hạn bộ nhớ.',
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
        'Floyd chạy `O(μ + λ)` với bộ nhớ phụ `O(1)`; dựng bảng nhảy `O(n log k)`, mỗi truy vấn `O(log k)`. Luôn dùng `long long` cho `k` và dịch bit bằng số 64 bit.',
    },
  ],
};

export default content;
