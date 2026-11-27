import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'segment-tree-techniques',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Nhiều câu hỏi không thể trả lời nếu mỗi nút chỉ lưu một số. Ví dụ: "đoạn con liên tiếp có tổng lớn nhất trong `[l, r]`". Biết đáp án của hai nửa vẫn chưa đủ, vì đoạn tốt nhất có thể **vắt qua** điểm giữa. Cách giải: cho mỗi nút lưu **nhiều thông tin** sao cho ghép hai con vẫn tính được đầy đủ.',
        },
        {
          type: 'p',
          text: 'Với tổng lớn nhất, nút lưu bộ bốn: `sum` (tổng cả đoạn), `pref` (tiền tố tốt nhất), `suf` (hậu tố tốt nhất), `best` (đoạn con tốt nhất). Ví dụ `[2, -5 | 3, 4]`: nửa trái `(sum -3, pref 2, suf -5, best 2)`, nửa phải `(7, 7, 7, 7)`. Ghép: `best = max(2, 7, suf trái + pref phải = -5 + 7) = 7`.',
        },
        {
          type: 'p',
          text: 'Kỹ thuật thứ hai là **đi xuống cây** để tìm vị trí: thay vì chặt nhị phân bên ngoài (`O(log² n)`), ta đứng ở nút, nhìn thông tin của con trái để quyết định rẽ trái hay phải, tổng cộng `O(log n)`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'table',
          headers: ['Bài toán', 'Nút lưu', 'Ghép hai con L, R'],
          rows: [
            [
              'Đoạn con tổng lớn nhất',
              '`sum, pref, suf, best`',
              '`sum = L.sum + R.sum`; `pref = max(L.pref, L.sum + R.pref)`; `suf = max(R.suf, R.sum + L.suf)`; `best = max(L.best, R.best, L.suf + R.pref)`',
            ],
            [
              'Dãy con ngoặc đúng dài nhất',
              '`pairs` (cặp đã khớp), `open` (`(` thừa), `close` (`)` thừa)',
              '`m = min(L.open, R.close)`; `pairs = L.pairs + R.pairs + m`; `open = L.open + R.open - m`; `close = L.close + R.close - m`. Đáp án `2 · pairs`',
            ],
          ],
        },
        {
          type: 'steps',
          items: [
            '**Tìm vị trí đầu tiên có `a[i] ≥ x`** trên cây lưu max: nếu `t[id] < x` thì không có, trả `-1`.',
            'Nếu nút là lá thì trả về `l`.',
            'Nếu max của con trái `≥ x` thì đi xuống con trái; ngược lại đi xuống con phải. Mỗi tầng đi đúng một nhánh nên `O(log n)`.',
            'Muốn chỉ tìm trong `[u, n]`: bỏ qua nút nằm ngoài, và khi con trái không có đáp án thì mới thử con phải — vẫn `O(log n)`.',
            '**Segment tree trên giá trị**: rời rạc hóa giá trị về `1..m`, lá thứ `v` đếm số lần giá trị `v` xuất hiện. Đi xuống cây theo số đếm sẽ tìm được **phần tử nhỏ thứ k** trong tập đang có.',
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
          title: 'Cách nghĩ ra nút phức hợp',
          text: 'Hỏi: "đáp án của đoạn ghép gồm những trường hợp nào?" — nằm hẳn bên trái, hẳn bên phải, hoặc vắt qua giữa. Trường hợp vắt qua cần thông tin gì ở mép mỗi nửa, thì thêm thông tin đó vào nút. Viết riêng một hàm `merge(L, R)` dùng chung cho `build`, `update`, `get`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Phép ghép **không giao hoán**: `merge(L, R)` khác `merge(R, L)`, nên khi truy vấn phải ghép đúng thứ tự trái rồi phải. Phần tử trung hòa cho nút phức hợp phải chọn cẩn thận (ví dụ `best = -∞` nếu đoạn con bắt buộc khác rỗng). Đi xuống cây chỉ đúng khi điều kiện có tính đơn điệu theo nút (max, tổng không âm).',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đoạn con tổng lớn nhất trong [l, r], có cập nhật điểm',
      source: `#include <bits/stdc++.h>
using namespace std;

// Input: n q, dãy a[1..n]; q dòng: "1 i v" (gán a[i] = v) hoặc "2 l r"
// Output: tổng lớn nhất của một đoạn con liên tiếp khác rỗng trong a[l..r]
const int MAXN = 100005;
const long long NEG = -(1LL << 60);
struct Node { long long sum, pref, suf, best; };
Node t[4 * MAXN];
long long a[MAXN];
int n;

Node leaf(long long v) { return {v, v, v, v}; }
Node merge(const Node &L, const Node &R) {
    if (L.best == NEG) return R; // nút rỗng (trung hòa)
    if (R.best == NEG) return L;
    Node res;
    res.sum = L.sum + R.sum;
    res.pref = max(L.pref, L.sum + R.pref);
    res.suf = max(R.suf, R.sum + L.suf);
    res.best = max({L.best, R.best, L.suf + R.pref}); // vắt qua điểm giữa
    return res;
}

void build(int id, int l, int r) {
    if (l == r) { t[id] = leaf(a[l]); return; }
    int mid = (l + r) / 2;
    build(2 * id, l, mid); build(2 * id + 1, mid + 1, r);
    t[id] = merge(t[2 * id], t[2 * id + 1]);
}

void update(int id, int l, int r, int i, long long v) {
    if (l == r) { t[id] = leaf(v); return; }
    int mid = (l + r) / 2;
    if (i <= mid) update(2 * id, l, mid, i, v);
    else update(2 * id + 1, mid + 1, r, i, v);
    t[id] = merge(t[2 * id], t[2 * id + 1]);
}

Node get(int id, int l, int r, int u, int v) {
    if (v < l || r < u) return {0, 0, 0, NEG};
    if (u <= l && r <= v) return t[id];
    int mid = (l + r) / 2;
    // ghép đúng thứ tự: trái trước, phải sau
    return merge(get(2 * id, l, mid, u, v), get(2 * id + 1, mid + 1, r, u, v));
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int q;
    cin >> n >> q;
    for (int i = 1; i <= n; i++) cin >> a[i];
    build(1, 1, n);
    while (q--) {
        int type, x; long long y;
        cin >> type >> x >> y;
        if (type == 1) update(1, 1, n, x, y);
        else cout << get(1, 1, n, x, (int)y).best << "\\n";
    }
    return 0;
}
`,
      explain:
        'Mỗi thao tác `O(log n)`, bộ nhớ `O(4n)` nút. Nút rỗng được đánh dấu bằng `best = NEG` để phép ghép bỏ qua nó, tránh cộng nhầm giá trị âm vô cùng.',
    },
  ],
};

export default content;
