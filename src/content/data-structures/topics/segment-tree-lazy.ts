import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'segment-tree-lazy',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán: cộng `v` vào **mọi phần tử** của đoạn `[l, r]` và hỏi tổng đoạn. Nếu cập nhật từng lá, một thao tác tốn `O(n)`. Lan truyền lười (lazy propagation) giữ được `O(log n)` cho cả hai loại.',
        },
        {
          type: 'p',
          text: 'Ý tưởng: khi một nút nằm **trọn** trong đoạn cập nhật, ta sửa ngay giá trị của nút (`t[id] += v · độ dài`) rồi **ghi một nhãn** `lazy[id] += v` thay vì đi xuống các con. Chỉ khi sau này cần đi xuống nút đó, ta mới **đẩy nhãn** xuống hai con (hàm `push`). Giống việc ghi giấy hẹn: "cả nhánh này nợ +v", lúc nào cần mới chia ra.',
        },
        {
          type: 'p',
          text: 'Ví dụ `a = [1, 2, 3, 4]`, cộng 10 vào `[1, 4]`: chỉ gốc bị sửa, tổng thành 50, `lazy[gốc] = 10`. Hỏi tổng `[1, 2]`: đi qua gốc nên `push` xuống, nút `[1,2]` nhận `3 + 10·2 = 23`. Đáp án 23.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            '`apply(id, len, v)`: cộng `v·len` vào `t[id]` và cộng `v` vào `lazy[id]`.',
            '`push(id, l, r)`: nếu `lazy[id] ≠ 0`, gọi `apply` cho hai con với độ dài của từng con, rồi đặt `lazy[id] = 0`.',
            '`update(id, l, r, u, v, x)`: ngoài đoạn thì thoát; trọn trong thì `apply` và thoát; còn lại `push`, gọi hai con, rồi `t[id] = t[2id] + t[2id+1]`.',
            '`get(id, l, r, u, v)`: giống segment tree thường nhưng phải `push` **trước khi** đi xuống con.',
            'Mỗi thao tác chỉ chạm `O(log n)` nút, nên vẫn là `O(log n)`.',
          ],
        },
        {
          type: 'p',
          text: 'Khi có **hai loại cập nhật** — gán `[l, r] = x` và cộng `[l, r] += x` — mỗi nút giữ hai nhãn: `asg` (có gán hay không, gán giá trị nào) và `add`. Quy ước: nhãn của nút luôn hiểu là "**gán trước, cộng sau**".',
        },
        {
          type: 'table',
          headers: ['Nhãn mới đến nút', 'Sửa t[id]', 'Sửa nhãn'],
          rows: [
            ['Gán `x`', '`t = x · len`', '`asg = x`, **xóa** `add = 0` (phép gán đè mọi phép cộng cũ)'],
            ['Cộng `x`', '`t += x · len`', 'Nếu đang có `asg` thì `asg += x`; ngược lại `add += x`'],
            ['Khi `push`', '—', 'Đẩy `asg` xuống con trước, rồi đẩy `add`, sau đó xóa cả hai'],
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
          text: 'Gom mọi thao tác sửa nhãn vào **một hàm `apply`** duy nhất; `update` và `push` đều chỉ gọi `apply`. Khi đó thứ tự nhãn chỉ cần đúng ở một chỗ. Dùng cờ riêng `hasAsg` thay vì giá trị đặc biệt, vì có thể gán bằng 0. Biến thể **cộng đoạn, max đoạn**: nhãn cộng **không nhân độ dài**, `apply(id, x)` chỉ làm `t[id] += x; lz[id] += x`, còn khi gộp thì `t[id] = max(t[2*id], t[2*id+1])`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên `push` trước khi đi xuống con trong `get` hoặc `update` là lỗi số một. Nhân nhãn với **độ dài đoạn** của từng con, không phải của cha. Áp sai thứ tự gán/cộng (cộng rồi mới gán) sẽ làm mất phép gán. Tổng dễ tràn: dùng `long long`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Lazy propagation: cộng đoạn, gán đoạn, tổng đoạn',
      source: `#include <bits/stdc++.h>
using namespace std;

// Input: n q, dãy a[1..n]; q dòng: "1 l r x" (cộng x), "2 l r x" (gán x), "3 l r" (hỏi tổng)
// Output: kết quả mỗi truy vấn loại 3
const int MAXN = 100005;
long long a[MAXN], t[4 * MAXN], addv[4 * MAXN], asgv[4 * MAXN];
bool hasAsg[4 * MAXN];

// áp nhãn lên nút id quản lý đoạn dài len; quy ước: gán trước, cộng sau
void apply(int id, long long len, bool isAsg, long long x) {
    if (isAsg) {
        t[id] = x * len;
        hasAsg[id] = true; asgv[id] = x; addv[id] = 0; // gán đè phép cộng cũ
    } else {
        t[id] += x * len;
        if (hasAsg[id]) asgv[id] += x; else addv[id] += x;
    }
}

void push(int id, int l, int r) {
    int mid = (l + r) / 2;
    if (hasAsg[id]) {
        apply(2 * id, mid - l + 1, true, asgv[id]);
        apply(2 * id + 1, r - mid, true, asgv[id]);
        hasAsg[id] = false;
    }
    if (addv[id] != 0) {
        apply(2 * id, mid - l + 1, false, addv[id]);
        apply(2 * id + 1, r - mid, false, addv[id]);
        addv[id] = 0;
    }
}

void build(int id, int l, int r) {
    if (l == r) { t[id] = a[l]; return; }
    int mid = (l + r) / 2;
    build(2 * id, l, mid); build(2 * id + 1, mid + 1, r);
    t[id] = t[2 * id] + t[2 * id + 1];
}

void update(int id, int l, int r, int u, int v, bool isAsg, long long x) {
    if (v < l || r < u) return;
    if (u <= l && r <= v) { apply(id, r - l + 1, isAsg, x); return; }
    push(id, l, r); // đẩy nhãn trước khi xuống con
    int mid = (l + r) / 2;
    update(2 * id, l, mid, u, v, isAsg, x);
    update(2 * id + 1, mid + 1, r, u, v, isAsg, x);
    t[id] = t[2 * id] + t[2 * id + 1];
}

long long get(int id, int l, int r, int u, int v) {
    if (v < l || r < u) return 0;
    if (u <= l && r <= v) return t[id];
    push(id, l, r);
    int mid = (l + r) / 2;
    return get(2 * id, l, mid, u, v) + get(2 * id + 1, mid + 1, r, u, v);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    for (int i = 1; i <= n; i++) cin >> a[i];
    build(1, 1, n);
    while (q--) {
        int type, l, r;
        cin >> type >> l >> r;
        if (type == 3) { cout << get(1, 1, n, l, r) << "\\n"; continue; }
        long long x;
        cin >> x;
        update(1, 1, n, l, r, type == 2, x);
    }
    return 0;
}
`,
      explain:
        'Mỗi thao tác `O(log n)`, bộ nhớ `O(4n)`. Điểm mấu chốt là hàm `apply`: phép gán xóa nhãn cộng, phép cộng gộp vào nhãn gán nếu nút đang có nhãn gán.',
    },
  ],
};

export default content;
