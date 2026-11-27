import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'parallel-binary-search',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài mẫu: mảng $a$ có $n$ phần tử, ban đầu toàn 0. Có $k$ cập nhật theo thứ tự thời gian, mỗi cập nhật cộng $v$ vào đoạn $[l, r]$. Mỗi truy vấn trong $q$ truy vấn cho $p$ và $\\mathit{need}$, hỏi sớm nhất sau cập nhật thứ mấy thì $a[p] \\ge \\mathit{need}$.',
        },
        {
          type: 'p',
          text: 'Với một truy vấn, ta chặt nhị phân thời điểm $t$. Mỗi lần kiểm tra phải mô phỏng lại $t$ cập nhật trên BIT, mỗi cập nhật mất khoảng $\\log n$ bước, nên tốn $O(k \\log n)$. Làm riêng như vậy cho cả $q$ truy vấn thì quá chậm.',
        },
        {
          type: 'p',
          text: '**Tìm kiếm nhị phân song song** cho mọi truy vấn cùng chặt nhị phân một lúc. Ở mỗi vòng, mỗi truy vấn có khoảng $[\\mathit{lo}, \\mathit{hi}]$ và điểm giữa $\\mathit{mid}$ riêng. Ta mô phỏng các cập nhật đúng một lần, từ 1 tới $k$, và ngay sau cập nhật thứ $t$ thì kiểm tra mọi truy vấn có $\\mathit{mid} = t$. Sau khoảng $\\log k$ vòng, mọi khoảng đều thu về một điểm.',
        },
        {
          type: 'p',
          text: 'Ví dụ với $n = 5$ và ba cập nhật: (1) cộng 2 vào $[1, 3]$, (2) cộng 1 vào $[2, 5]$, (3) cộng 3 vào $[1, 5]$. Truy vấn $p = 2$, $\\mathit{need} = 3$ có $a[2] = 2$ sau (1) và $a[2] = 3$ sau (2), nên đáp án là 2. Truy vấn $p = 1$, $\\mathit{need} = 6$ chỉ có $a[1] = 5$ sau (3), vẫn chưa đủ, nên in ra `-1`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Mỗi truy vấn $i$ bắt đầu với $\\mathit{lo}[i] = 1$ và $\\mathit{hi}[i] = k + 1$. Giá trị $k + 1$ nghĩa là không bao giờ đạt.',
            'Ở mỗi vòng, gom các truy vấn còn $\\mathit{lo} < \\mathit{hi}$ theo `mid = (lo + hi) / 2`, bằng cách sắp xếp hoặc dùng danh sách theo $\\mathit{mid}$.',
            'Xóa BIT về 0, rồi lần lượt áp dụng cập nhật thứ $t$ với $t$ từ 1 đến $k$. Sau mỗi cập nhật, kiểm tra các truy vấn có $\\mathit{mid} = t$. Truy vấn nào đạt điều kiện thì gán `hi = mid`, ngược lại gán `lo = mid + 1`.',
            'Lặp lại cho tới khi không còn truy vấn nào có $\\mathit{lo} < \\mathit{hi}$, mất khoảng $\\log k$ vòng. Đáp án là $\\mathit{lo}$, hoặc in `-1` nếu $\\mathit{lo} = k + 1$.',
          ],
        },
        {
          type: 'p',
          text: 'Bảng dưới chạy tay truy vấn $p = 2$, $\\mathit{need} = 3$ của ví dụ. Vì $k = 3$ nên khoảng ban đầu là $[1, 4]$.',
        },
        {
          type: 'table',
          headers: ['Vòng', 'Khoảng và $\\mathit{mid}$', 'Kiểm tra', 'Khoảng mới'],
          rows: [
            ['1', '$[1, 4]$, $\\mathit{mid} = 2$', 'sau (2): $a[2] = 3 \\ge 3$', '$[1, 2]$'],
            ['2', '$[1, 2]$, $\\mathit{mid} = 1$', 'sau (1): $a[2] = 2 < 3$', '$[2, 2]$'],
            ['3', 'đã chốt', '—', 'đáp án 2'],
          ],
        },
        {
          type: 'p',
          text: 'Mỗi vòng tốn $O((k + q) \\log n)$ vì BIT xử lý cả cập nhật lẫn truy vấn, và có $O(\\log k)$ vòng. Tổng quát, với miền đáp án cỡ $C$, độ phức tạp là $O((n + q) \\log n \\log C)$. Khi cập nhật là nối hai đỉnh thì thay BIT bằng DSU.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Dấu hiệu nhận biết',
          text: 'Mỗi truy vấn riêng lẻ chặt nhị phân được, nhờ tính đơn điệu theo thời gian hay theo giá trị. Các cập nhật giống nhau cho mọi truy vấn, và đề cho phép làm offline. Bài luyện tập: Meteors (POI), phần tử nhỏ thứ $k$ trên đoạn, thời điểm sớm nhất hai đỉnh liên thông.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Phải **xóa sạch** BIT hay DSU ở đầu mỗi vòng. Giá trị cộng dồn dễ tràn `int`, nên dùng `long long`; cũng có thể dừng sớm khi tổng đã vượt $\\mathit{need}$. Nếu quên giá trị $k + 1$ cho trường hợp không bao giờ đạt, truy vấn vô nghiệm sẽ bị gán nhầm đáp án $k$.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Thời điểm sớm nhất a[p] ≥ need (tìm kiếm nhị phân song song)',
      source: `// Input: n k q; k dòng "l r v" (cộng v vào a[l..r]); q dòng "p need"
// Output: với mỗi truy vấn, cập nhật sớm nhất làm a[p] >= need, hoặc -1
#include <bits/stdc++.h>
using namespace std;

int n;
vector<long long> bit;
void add(int i, long long v) { for (; i <= n; i += i & -i) bit[i] += v; }
long long get(int i) { long long s = 0; for (; i > 0; i -= i & -i) s += bit[i]; return s; }

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int k, q;
    cin >> n >> k >> q;
    vector<int> L(k + 1), R(k + 1);
    vector<long long> V(k + 1);
    for (int t = 1; t <= k; t++) cin >> L[t] >> R[t] >> V[t];
    vector<int> p(q), lo(q, 1), hi(q, k + 1);
    vector<long long> need(q);
    for (int i = 0; i < q; i++) cin >> p[i] >> need[i];

    bool changed = true;
    while (changed) {
        changed = false;
        vector<vector<int>> atMid(k + 1); // atMid[t]: truy vấn cần kiểm tra sau cập nhật t
        for (int i = 0; i < q; i++)
            if (lo[i] < hi[i]) { atMid[(lo[i] + hi[i]) / 2].push_back(i); changed = true; }
        if (!changed) break;
        bit.assign(n + 2, 0); // xóa sạch BIT mỗi vòng
        for (int t = 1; t <= k; t++) {
            add(L[t], V[t]);       // cộng đoạn = hai điểm trên mảng hiệu
            add(R[t] + 1, -V[t]);
            for (int i : atMid[t]) {
                if (get(p[i]) >= need[i]) hi[i] = t;
                else lo[i] = t + 1;
            }
        }
    }
    for (int i = 0; i < q; i++) cout << (lo[i] == k + 1 ? -1 : lo[i]) << '\\n';
    return 0;
}
`,
      explain: 'Có $O(\\log k)$ vòng, mỗi vòng tốn $O((k + q) \\log n)$, bộ nhớ $O(n + k + q)$. Chỉ số $\\mathit{mid}$ luôn nằm trong $[1, k]$ vì $\\mathit{lo} < \\mathit{hi} \\le k + 1$, nên truy cập mảng `atMid` không vượt chỉ số.',
    },
  ],
};

export default content;
