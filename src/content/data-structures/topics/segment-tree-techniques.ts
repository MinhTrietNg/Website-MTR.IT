import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'segment-tree-techniques',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Nhiều câu hỏi không trả lời được nếu mỗi nút chỉ lưu một số. Ví dụ, tìm đoạn con liên tiếp có tổng lớn nhất trong $[l, r]$. Biết đáp án của hai nửa vẫn chưa đủ, vì đoạn tốt nhất có thể vắt qua điểm giữa. Cách giải là cho mỗi nút lưu **nhiều thông tin** hơn, đủ để ghép hai con vẫn tính được đáp án.',
        },
        {
          type: 'p',
          text: 'Với tổng lớn nhất, nút lưu bốn trường. Trường `sum` là tổng cả đoạn, `pref` là tổng tiền tố lớn nhất, `suf` là tổng hậu tố lớn nhất, `best` là tổng đoạn con lớn nhất. Ví dụ dãy $2, -5, 3, 4$ chia thành hai nửa $[2, -5]$ và $[3, 4]$. Nửa trái có `sum = -3`, `pref = 2`, `suf = -3`, `best = 2`, còn nửa phải có cả bốn trường bằng 7.',
        },
        {
          type: 'p',
          text: 'Khi ghép, `best` là số lớn nhất trong ba số 2, 7 và $-3 + 7 = 4$, tức là 7. Số thứ ba là `suf` của nửa trái cộng `pref` của nửa phải, ứng với đoạn vắt qua điểm giữa.',
        },
        {
          type: 'p',
          text: 'Kỹ thuật thứ hai là **đi xuống cây** để tìm vị trí. Chặt nhị phân theo đáp án bên ngoài cây, mỗi bước gọi một truy vấn, tốn tổng cộng $O(\\log^2 n)$. Đi xuống cây thì ở mỗi nút, ta nhìn thông tin của con trái để quyết định rẽ trái hay phải, nên chỉ tốn $O(\\log n)$. Ở đây $\\log n$ là logarit cơ số 2 của $n$, khoảng 17 khi $n = 10^5$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'table',
          headers: ['Bài toán', 'Nút lưu', 'Ghép hai con $L$, $R$'],
          rows: [
            [
              'Đoạn con tổng lớn nhất',
              '`sum, pref, suf, best`',
              '`sum = L.sum + R.sum`; `pref = max(L.pref, L.sum + R.pref)`; `suf = max(R.suf, R.sum + L.suf)`; `best = max(L.best, R.best, L.suf + R.pref)`',
            ],
            [
              'Dãy con ngoặc đúng dài nhất trong $[l, r]$, các ký tự được chọn không cần liền nhau',
              '`pairs` (số cặp đã khớp), `open` (số `(` thừa), `close` (số `)` thừa)',
              '`m = min(L.open, R.close)`; `pairs = L.pairs + R.pairs + m`; `open = L.open + R.open - m`; `close = L.close + R.close - m`. Đáp án là $2 \\cdot \\mathit{pairs}$',
            ],
          ],
        },
        {
          type: 'p',
          text: 'Tìm vị trí đầu tiên có $a[i] \\ge x$ trên cây lưu max:',
        },
        {
          type: 'steps',
          items: [
            'Nếu $t[\\mathit{id}] < x$ thì không có vị trí nào, trả về `-1`.',
            'Nếu nút là lá thì trả về $l$.',
            'Nếu max của con trái lớn hơn hoặc bằng $x$ thì đi xuống con trái, ngược lại đi xuống con phải. Mỗi tầng chỉ đi đúng một nhánh, nên tốn $O(\\log n)$.',
            'Muốn chỉ tìm trong $[u, n]$ thì bỏ qua nút nằm ngoài đoạn này, và chỉ thử con phải khi con trái không có đáp án. Độ phức tạp vẫn là $O(\\log n)$.',
          ],
        },
        {
          type: 'p',
          text: 'Một biến thể khác là **segment tree trên giá trị**. Rời rạc hóa giá trị về các số từ 1 đến $m$, lá thứ $v$ đếm số lần giá trị $v$ xuất hiện. Đi xuống cây theo số đếm sẽ tìm được phần tử nhỏ thứ $k$ trong tập đang có.',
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
          text: 'Tự hỏi đáp án của đoạn ghép gồm những trường hợp nào. Thường có ba trường hợp: nằm hẳn bên trái, nằm hẳn bên phải, hoặc vắt qua giữa. Trường hợp vắt qua cần thông tin gì ở mép mỗi nửa thì thêm thông tin đó vào nút. Viết riêng một hàm `merge(L, R)` dùng chung cho `build`, `update` và `get`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Phép ghép không có tính giao hoán: `merge(L, R)` khác `merge(R, L)`, nên khi truy vấn phải ghép đúng thứ tự trái rồi phải. Phần tử trung hòa cho nút phức hợp phải chọn cẩn thận, ví dụ cho `best` bằng âm vô cùng nếu đoạn con bắt buộc khác rỗng. Đi xuống cây chỉ đúng khi điều kiện đơn điệu theo nút, như max hoặc tổng các số không âm.',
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
        'Mỗi thao tác tốn $O(\\log n)$, bộ nhớ $O(n)$ với mảng $4n$ nút. Nút rỗng được đánh dấu bằng `best = NEG` để hàm `merge` bỏ qua nó, tránh cộng nhầm giá trị $-\\infty$.',
    },
  ],
};

export default content;
