import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'segment-tree',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán: mảng $a[1..n]$ có hai loại thao tác. Thao tác gán đặt $a[i] = v$, thao tác hỏi tính tổng (hoặc min, max, ƯCLN) trên đoạn $[l, r]$. Làm trực tiếp thì mỗi câu hỏi tốn $O(n)$. **Cây phân đoạn (segment tree)** làm cả hai thao tác trong $O(\\log n)$, với $\\log n$ (cơ số 2) xấp xỉ chiều cao của cây.',
        },
        {
          type: 'p',
          text: 'Mỗi nút của cây quản lý một đoạn, gốc quản lý $[1, n]$. Nút quản lý $[l, r]$ chia đôi tại `mid = (l + r) / 2` cho hai con $[l, \\mathit{mid}]$ và $[\\mathit{mid} + 1, r]$. Lá quản lý một phần tử. Mỗi nút lưu kết quả của đoạn mình, tính bằng cách kết hợp kết quả của hai con.',
        },
        {
          type: 'p',
          text: 'Ví dụ với $a = [2, 5, 1, 4]$: gốc $[1, 4]$ lưu 12, hai con $[1, 2]$ và $[3, 4]$ lưu 7 và 5. Đoạn hỏi $[2, 4]$ được ghép từ nút $[2, 2]$ lưu 5 và nút $[3, 4]$ lưu 5, nên đáp án là 10. Ta chỉ cộng giá trị của vài nút chứ không cộng từng phần tử.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Lưu cây trong mảng $t$ kích thước $4n$. Nút $\\mathit{id}$ có hai con $2 \\cdot \\mathit{id}$ và $2 \\cdot \\mathit{id} + 1$, gốc là nút 1.',
            'Xây cây bằng `build(id, l, r)`. Nếu $l = r$ thì gán `t[id] = a[l]`, ngược lại xây hai con rồi gán `t[id] = t[2 * id] + t[2 * id + 1]`. Cả bước xây tốn $O(n)$.',
            'Cập nhật điểm bằng `update(id, l, r, i, v)`: đi xuống đúng một nhánh chứa $i$ tới lá rồi gán giá trị. Trên đường quay lên, tính lại các nút đã đi qua. Mỗi lần cập nhật tốn $O(\\log n)$.',
            'Truy vấn bằng `get(id, l, r, u, v)`. Nếu $[l, r]$ nằm ngoài $[u, v]$ thì trả về phần tử trung hòa (0 với phép tổng). Nếu $[l, r]$ nằm trọn trong $[u, v]$ thì trả về $t[\\mathit{id}]$. Còn lại hỏi hai con rồi kết hợp, tổng cộng $O(\\log n)$.',
            'Đổi sang min, max hay ƯCLN: thay phép $+$ và phần tử trung hòa, lần lượt là $+\\infty$, $-\\infty$ và 0. Phép kết hợp chỉ cần có **tính kết hợp**, tức $(x \\circ y) \\circ z = x \\circ (y \\circ z)$.',
          ],
        },
        {
          type: 'table',
          headers: ['Tiêu chí', 'Segment tree', 'Fenwick tree (BIT)'],
          rows: [
            ['Phép toán hỗ trợ', 'Mọi phép có tính kết hợp: tổng, min, max, ƯCLN', 'Chủ yếu tổng, XOR (cần phép ngược); max tiền tố nếu giá trị chỉ tăng, min tiền tố nếu giá trị chỉ giảm'],
            ['Min, max trên đoạn bất kỳ', 'Có', 'Không trực tiếp'],
            ['Bộ nhớ', '$4n$', '$n + 1$'],
            ['Độ dài code, hằng số', 'Dài hơn, chậm hơn chút', 'Ngắn, nhanh'],
            ['Mở rộng (cập nhật đoạn)', 'Dễ, bằng lazy propagation', 'Hạn chế'],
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
          text: 'Viết ba hàm `build`, `update`, `get` với cùng bộ tham số đầu `(id, l, r)` để không nhầm. Bài chỉ cần tổng thì BIT nhanh hơn. Bài cần min, max, ƯCLN hoặc thông tin phức tạp hơn thì chọn segment tree.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Mảng cây khai báo $2n$ phần tử sẽ tràn chỉ số, nên luôn khai báo $4n$. Phần tử trung hòa sai, ví dụ trả 0 cho truy vấn min, cho đáp án sai mà chương trình không báo lỗi gì. Tổng trên đoạn dễ vượt `int`, nên dùng `long long`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Segment tree: gán điểm, tổng đoạn',
      source: `#include <bits/stdc++.h>
using namespace std;

// Input: n q, dãy a[1..n]; q dòng: "1 i v" (gán a[i] = v) hoặc "2 l r" (hỏi tổng a[l..r])
// Output: kết quả mỗi truy vấn loại 2
const int MAXN = 100005;
int n;
long long a[MAXN], t[4 * MAXN];

void build(int id, int l, int r) {
    if (l == r) { t[id] = a[l]; return; }
    int mid = (l + r) / 2;
    build(2 * id, l, mid);
    build(2 * id + 1, mid + 1, r);
    t[id] = t[2 * id] + t[2 * id + 1]; // kết hợp hai con
}

void update(int id, int l, int r, int i, long long v) {
    if (l == r) { t[id] = v; return; }
    int mid = (l + r) / 2;
    if (i <= mid) update(2 * id, l, mid, i, v);
    else update(2 * id + 1, mid + 1, r, i, v);
    t[id] = t[2 * id] + t[2 * id + 1];
}

long long get(int id, int l, int r, int u, int v) {
    if (v < l || r < u) return 0;          // ngoài đoạn: phần tử trung hòa
    if (u <= l && r <= v) return t[id];    // nằm trọn trong đoạn hỏi
    int mid = (l + r) / 2;
    return get(2 * id, l, mid, u, v) + get(2 * id + 1, mid + 1, r, u, v);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int q;
    cin >> n >> q;
    for (int i = 1; i <= n; i++) cin >> a[i];
    build(1, 1, n);
    while (q--) {
        int type;
        cin >> type;
        if (type == 1) {
            int i; long long v;
            cin >> i >> v;
            update(1, 1, n, i, v);
        } else {
            int l, r;
            cin >> l >> r;
            cout << get(1, 1, n, l, r) << "\\n";
        }
    }
    return 0;
}
`,
      explain:
        'Xây cây tốn $O(n)$, mỗi cập nhật và truy vấn tốn $O(\\log n)$. Bộ nhớ là $O(n)$, cụ thể là mảng $4n$ phần tử. Đổi sang min chỉ cần thay `+` bằng `min` và đổi giá trị trả về khi ngoài đoạn thành `LLONG_MAX`.',
    },
  ],
};

export default content;
