import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'segment-tree-lazy',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán: cộng $x$ vào mọi phần tử của đoạn $[l, r]$ và hỏi tổng đoạn. Nếu cập nhật từng lá, một thao tác tốn $O(n)$. **Lan truyền lười** (lazy propagation) giữ được $O(\\log n)$ cho cả hai loại thao tác. Ở đây $\\log n$ (cơ số 2) là số lần chia đôi $n$ cho tới khi còn 1; với $n = 10^5$ là khoảng 17.',
        },
        {
          type: 'p',
          text: 'Khi một nút nằm trọn trong đoạn cập nhật, ta cộng ngay $x \\cdot \\mathit{len}$ vào giá trị $t[\\mathit{id}]$ của nút, với $\\mathit{len}$ là độ dài đoạn của nút. Sau đó ta ghi nhãn `lazy[id] += x` và dừng, không đi xuống các con. Chỉ khi sau này cần đi xuống nút đó, ta mới **đẩy nhãn** xuống hai con bằng hàm `push`. Nhãn giống một tờ giấy ghi nợ cho cả nhánh: mọi phần tử trong nhánh còn được cộng $x$, khi nào cần mới chia xuống.',
        },
        {
          type: 'p',
          text: 'Ví dụ với $a = [1, 2, 3, 4]$, cộng 10 vào đoạn $[1, 4]$. Chỉ gốc bị sửa: tổng thành 50 và nhãn của gốc bằng 10. Khi hỏi tổng đoạn $[1, 2]$, ta đi qua gốc nên gọi `push`, và nút $[1, 2]$ nhận $3 + 10 \\cdot 2 = 23$. Đáp án là 23.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Hàm `apply(id, len, x)` cộng $x \\cdot \\mathit{len}$ vào $t[\\mathit{id}]$ và cộng $x$ vào $\\mathit{lazy}[\\mathit{id}]$.',
            'Hàm `push(id, l, r)`: nếu $\\mathit{lazy}[\\mathit{id}] \\ne 0$ thì gọi `apply` cho hai con với độ dài của từng con, rồi gán `lazy[id] = 0`.',
            'Hàm `update(id, l, r, u, v, x)`: nút nằm ngoài đoạn thì thoát, nằm trọn trong đoạn thì gọi `apply` rồi thoát. Còn lại gọi `push`, gọi đệ quy hai con, rồi gán `t[id] = t[2 * id] + t[2 * id + 1]`.',
            'Hàm `get(id, l, r, u, v)` giống segment tree thường, nhưng phải gọi `push` trước khi đi xuống con.',
            'Mỗi thao tác chỉ chạm $O(\\log n)$ nút, nên vẫn tốn $O(\\log n)$.',
          ],
        },
        {
          type: 'p',
          text: 'Khi có hai loại cập nhật là gán mọi phần tử của $[l, r]$ bằng $x$ và cộng $x$ vào mọi phần tử của $[l, r]$, mỗi nút giữ hai nhãn. Trong code mẫu, cờ `hasAsg[id]` cho biết nút có nhãn gán hay không, `asgv[id]` giữ giá trị gán, `addv[id]` giữ lượng cộng thêm. Hàm `apply` nhận thêm cờ `isAsg` để biết nhãn mới là gán hay cộng. Quy ước: hai nhãn của một nút luôn được hiểu là **gán trước, cộng sau**.',
        },
        {
          type: 'table',
          headers: ['Nhãn mới đến nút', 'Sửa $t[\\mathit{id}]$', 'Sửa nhãn'],
          rows: [
            ['Gán $x$', '`t[id] = x * len`', '`asgv[id] = x`, `addv[id] = 0` vì phép gán đè mọi phép cộng cũ'],
            ['Cộng $x$', '`t[id] += x * len`', 'Nếu `hasAsg[id]` thì `asgv[id] += x`, ngược lại `addv[id] += x`'],
            ['Khi gọi `push`', '—', 'Đẩy nhãn gán xuống con trước, rồi đẩy nhãn cộng, sau đó xóa cả hai'],
          ],
        },
        {
          type: 'p',
          text: 'Biến thể cộng đoạn, hỏi max đoạn: nhãn cộng không nhân với độ dài, vì cộng $x$ vào mọi phần tử thì max cũng tăng đúng $x$. Khi đó `apply(id, x)` chỉ làm `t[id] += x; lazy[id] += x`, còn khi gộp thì gán `t[id] = max(t[2 * id], t[2 * id + 1])`.',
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
          text: 'Gom mọi thao tác sửa nhãn vào một hàm `apply` duy nhất, để `update` và `push` đều chỉ gọi `apply`. Khi đó thứ tự nhãn chỉ cần đúng ở một chỗ. Dùng cờ riêng `hasAsg` thay vì một giá trị đặc biệt, vì đề có thể gán bằng 0.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Lỗi hay gặp nhất là quên gọi `push` trước khi đi xuống con trong `get` hoặc `update`. Nhãn phải nhân với độ dài đoạn của từng con, không phải của cha. Áp sai thứ tự, tức cộng rồi mới gán, sẽ làm mất phép gán. Tổng dễ tràn nên dùng `long long`.',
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
        'Mỗi thao tác tốn $O(\\log n)$, bộ nhớ $O(n)$ với các mảng $4n$ phần tử. Mọi thay đổi nhãn nằm trong hàm `apply`: phép gán xóa nhãn cộng, phép cộng gộp vào nhãn gán nếu nút đang có nhãn gán.',
    },
  ],
};

export default content;
