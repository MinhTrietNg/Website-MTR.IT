import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'sparse-table',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán: cho mảng `a` gồm `n` số **không thay đổi**, trả lời `q` câu hỏi "giá trị nhỏ nhất trên đoạn `[l, r]` là bao nhiêu?". Duyệt từng đoạn tốn `O(n)` mỗi câu, quá chậm khi `n, q` tới `10^5`.',
        },
        {
          type: 'p',
          text: 'Sparse table chuẩn bị trước đáp án cho mọi đoạn có độ dài là **lũy thừa của 2**: `st[k][i]` = min của đoạn bắt đầu ở `i`, dài `2^k`. Đoạn dài `2^k` chính là hai đoạn dài `2^(k-1)` ghép lại, nên `st[k][i] = min(st[k-1][i], st[k-1][i + 2^(k-1)])`.',
        },
        {
          type: 'p',
          text: 'Khi hỏi đoạn `[l, r]` dài `len`, lấy `k` lớn nhất với `2^k ≤ len`. Hai đoạn `[l, l + 2^k - 1]` và `[r - 2^k + 1, r]` **phủ kín** `[l, r]` (có thể chồng lên nhau). Vì min của một phần tử lấy hai lần vẫn không đổi, đáp án là min của hai ô bảng — chỉ `O(1)`.',
        },
        {
          type: 'p',
          text: 'Ví dụ `a = [5, 2, 4, 7, 1, 3]` (đánh số từ 0), hỏi `[1, 4]`: dài 4, `k = 2`, lấy `min(st[2][1], st[2][1]) = min(2,4,7,1) = 1`. Hỏi `[0, 2]`: dài 3, `k = 1`, lấy `min(st[1][0], st[1][1]) = min(2, 2) = 2`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Tính `lg[x]` = số mũ lớn nhất sao cho `2^k ≤ x`: `lg[1] = 0`, `lg[x] = lg[x / 2] + 1`.',
            'Gán `st[0][i] = a[i]` (đoạn dài 1).',
            'Với `k = 1, 2, ...` khi `2^k ≤ n`: với mọi `i` mà `i + 2^k ≤ n`, gán `st[k][i] = min(st[k-1][i], st[k-1][i + 2^(k-1)])`. Tổng `O(n log n)`.',
            'Truy vấn `[l, r]`: `k = lg[r - l + 1]`, trả về `min(st[k][l], st[k][r - 2^k + 1])`.',
          ],
        },
        {
          type: 'table',
          headers: ['k (độ dài 2^k)', 'i=0', 'i=1', 'i=2', 'i=3', 'i=4', 'i=5'],
          rows: [
            ['0 (dài 1)', '5', '2', '4', '7', '1', '3'],
            ['1 (dài 2)', '2', '2', '4', '1', '1', '—'],
            ['2 (dài 4)', '2', '1', '1', '—', '—', '—'],
          ],
        },
        {
          type: 'table',
          headers: ['Phép toán', 'Dùng được O(1)?', 'Lý do'],
          rows: [
            ['min, max, gcd, AND, OR', 'Có', 'Lấy trùng phần tử không làm sai kết quả'],
            ['Tổng, tích, XOR', 'Không', 'Phần chồng nhau bị tính hai lần; phải tách đoạn, mất `O(log n)`'],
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
          text: 'Mảng **tĩnh** và số truy vấn rất lớn (`10^6`): truy vấn `O(1)` nhanh hơn hẳn segment tree. Tính sẵn mảng `lg` thay vì gọi `log2` (dễ sai do số thực). Bảng cần `LOG = 17` khi `n ≤ 10^5`, `LOG = 20` khi `n ≤ 10^6`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Sparse table **không hỗ trợ cập nhật**: đổi một phần tử phải xây lại cả bảng. Đừng dùng mẹo hai đoạn chồng nhau cho tổng. Cẩn thận chỉ số ngoài mảng: chỉ tính `st[k][i]` khi `i + 2^k ≤ n`.',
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
        'Tiền xử lý `O(n log n)` thời gian và bộ nhớ, mỗi truy vấn `O(1)`. Muốn tìm max hay gcd chỉ cần thay hàm `min` ở cả hai chỗ.',
    },
  ],
};

export default content;
