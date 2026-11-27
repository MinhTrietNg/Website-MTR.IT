import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'segment-tree',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán: mảng `a[1..n]` có hai loại thao tác — **gán** `a[i] = v` và **hỏi** tổng (hoặc min, max, gcd) trên đoạn `[l, r]`. Làm thô mất `O(n)` mỗi câu hỏi. Cây phân đoạn làm cả hai trong `O(log n)`.',
        },
        {
          type: 'p',
          text: 'Mỗi nút của cây quản lý một đoạn. Gốc quản lý `[1, n]`; nút quản lý `[l, r]` chia đôi tại `mid = (l + r) / 2` cho hai con `[l, mid]` và `[mid + 1, r]`; lá quản lý một phần tử. Mỗi nút lưu kết quả của đoạn mình, tính bằng cách **kết hợp hai con**.',
        },
        {
          type: 'p',
          text: 'Ví dụ `a = [2, 5, 1, 4]`: gốc `[1,4]` lưu 12, hai con `[1,2]` lưu 7 và `[3,4]` lưu 5. Hỏi tổng `[2, 4]`: đoạn này được ghép từ nút `[2,2]` (5) và nút `[3,4]` (5), đáp án 10 — chỉ cần vài nút thay vì cộng từng phần tử.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Lưu cây trong mảng `t` kích thước `4n`: nút `id` có hai con `2·id` và `2·id + 1`, gốc là `1`.',
            '**Xây** `build(id, l, r)`: nếu `l == r` thì `t[id] = a[l]`; ngược lại xây hai con rồi `t[id] = t[2id] + t[2id+1]`. Tổng `O(n)`.',
            '**Cập nhật điểm** `update(id, l, r, i, v)`: đi xuống đúng một nhánh chứa `i` tới lá, gán giá trị, rồi tính lại các nút trên đường quay lên. `O(log n)`.',
            '**Truy vấn** `get(id, l, r, u, v)`: nếu `[l, r]` nằm ngoài `[u, v]` trả về phần tử trung hòa (0 với tổng); nếu nằm trọn trong thì trả `t[id]`; còn lại hỏi hai con rồi kết hợp. `O(log n)`.',
            'Đổi sang min/max/gcd: thay phép `+` và phần tử trung hòa (`+∞`, `-∞`, `0`). Phép kết hợp chỉ cần có **tính kết hợp**: `(x ∘ y) ∘ z = x ∘ (y ∘ z)`.',
          ],
        },
        {
          type: 'table',
          headers: ['Tiêu chí', 'Segment tree', 'Fenwick tree (BIT)'],
          rows: [
            ['Phép toán hỗ trợ', 'Mọi phép có tính kết hợp: tổng, min, max, gcd...', 'Chủ yếu tổng/XOR (cần phép ngược)'],
            ['Min/max trên đoạn bất kỳ', 'Có', 'Không trực tiếp'],
            ['Bộ nhớ', '`4n`', '`n + 1`'],
            ['Độ dài code, hằng số', 'Dài hơn, chậm hơn chút', 'Rất ngắn, nhanh'],
            ['Mở rộng (cập nhật đoạn...)', 'Dễ, bằng lazy propagation', 'Hạn chế'],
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
          text: 'Viết ba hàm `build`, `update`, `get` cùng bộ tham số `(id, l, r)` để không nhầm. Với bài chỉ cần tổng, BIT nhanh hơn; khi đề cần min/max/gcd hoặc thông tin phức tạp, chọn segment tree.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Mảng cây khai báo chỉ `2n` sẽ tràn chỉ số — luôn dùng `4n`. Phần tử trung hòa sai (ví dụ trả 0 cho truy vấn min) cho đáp án sai lặng lẽ. Tổng trên đoạn dễ vượt `int`, hãy dùng `long long`.',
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
        'Xây cây `O(n)`, mỗi cập nhật và truy vấn `O(log n)`, bộ nhớ `O(4n)`. Đổi sang min chỉ cần thay `+` bằng `min` và giá trị trả về khi ngoài đoạn thành `LLONG_MAX`.',
    },
  ],
};

export default content;
