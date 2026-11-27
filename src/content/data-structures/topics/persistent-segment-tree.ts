import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'persistent-segment-tree',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Segment tree **bền vững** (persistent) giữ lại **mọi phiên bản** của cây sau mỗi lần cập nhật, để sau này vẫn truy vấn được trên phiên bản cũ. Sao chép cả cây mỗi lần tốn `O(n)`, quá chậm.',
        },
        {
          type: 'p',
          text: 'Nhận xét then chốt: cập nhật một điểm chỉ làm thay đổi các nút trên **đường đi từ gốc xuống một lá**, tức `O(log n)` nút. Ta chỉ tạo bản sao mới cho đúng những nút đó; mọi nút khác được **dùng chung** với phiên bản cũ. Mỗi phiên bản được nhận diện bằng nút gốc của nó, lưu trong `root[v]`.',
        },
        {
          type: 'p',
          text: 'Ứng dụng kinh điển: **phần tử nhỏ thứ k trên đoạn** `[l, r]`. Nén giá trị về `1..m`, dựng cây đếm trên miền giá trị. Phiên bản `i` = cây đếm của tiền tố `a[1..i]`. Khi đó `cnt` của `root[r]` trừ `cnt` của `root[l-1]` chính là cây đếm của riêng đoạn `[l, r]`.',
        },
        {
          type: 'p',
          text: 'Ví dụ: `a = [3, 1, 2]`. Đoạn `[2, 3]` gồm `{1, 2}`; lấy phiên bản 3 trừ phiên bản 1 được số lần xuất hiện của từng giá trị trong đoạn, nên phần tử nhỏ thứ 1 là **1**, nhỏ thứ 2 là **2**.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Cấp phát nút từ một mảng lớn: mỗi nút có `L`, `R` (chỉ số con) và `cnt`. Nút `0` là **cây rỗng**: `L = R = 0`, `cnt = 0`, tự trỏ về chính nó nên không cần hàm build. Gán `root[0] = 0`.',
            '**Cập nhật** `update(prev, lo, hi, pos)`: tạo nút mới `cur` sao chép từ `prev`, tăng `cnt[cur]`. Nếu `lo < hi` thì chỉ đi xuống **một** con chứa `pos`, gán con đó bằng nút mới trả về; con còn lại giữ nguyên của `prev`.',
            'Dựng phiên bản: `root[i] = update(root[i-1], 1, m, vị trí nén của a[i])`. Tổng số nút `O(n log n)`.',
            '**Truy vấn trên phiên bản cũ**: gọi hàm truy vấn segment tree bình thường với gốc `root[v]`, cây cũ không bị sửa.',
            '**Nhỏ thứ k** trên `[l, r]`: đi đồng thời trên `u = root[l-1]` và `v = root[r]`. Đặt `t = cnt[L[v]] - cnt[L[u]]` (số phần tử của đoạn rơi vào nửa trái). Nếu `k <= t` đi sang trái; ngược lại `k -= t` và đi sang phải. Tới lá thì đó là đáp án.',
          ],
        },
        {
          type: 'table',
          headers: ['Phiên bản', 'Tiền tố đã thêm', 'Đếm giá trị 1', 'Đếm giá trị 2', 'Đếm giá trị 3'],
          rows: [
            ['0', '(rỗng)', '0', '0', '0'],
            ['1', '`3`', '0', '0', '1'],
            ['2', '`3, 1`', '1', '0', '1'],
            ['3', '`3, 1, 2`', '1', '1', '1'],
            ['3 trừ 1 (đoạn `[2, 3]`)', '`1, 2`', '1', '1', '0'],
          ],
        },
        {
          type: 'p',
          text: 'Truy vấn `k = 2` trên `[2, 3]`: ở gốc miền `[1, 3]`, nửa trái `[1, 2]` có `t = 2 - 0 = 2 >= k` nên đi trái. Ở miền `[1, 2]`, nửa trái `[1, 1]` có `t = 1 < 2`, nên `k = 1` và đi phải tới lá `2`. Đáp án là giá trị nén `2`.',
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
          text: 'Dùng mảng tĩnh `L[], R[], cnt[]` kích thước khoảng `n * 20` thay cho con trỏ và `new`: nhanh hơn và dễ gỡ lỗi. Nút `0` làm cây rỗng giúp bỏ hẳn bước build. Bài cập nhật đoạn trên phiên bản cũ thì nên cộng nhãn cố định tại nút (không đẩy xuống) để khỏi phải sao chép thêm nút.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Cấp phát thiếu nút gây ghi tràn mảng và sai ngẫu nhiên: mỗi cập nhật tạo `ceil(log2 m) + 1` nút. Không bao giờ sửa trực tiếp nút cũ, kể cả `cnt`, vì nó đang được phiên bản khác dùng chung. Nhớ dùng `root[l-1]`, không phải `root[l]`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Phần tử nhỏ thứ k trên đoạn bằng segment tree bền vững',
      source: `// Input: n q, dãy a[1..n] (|a[i]| <= 1e9), q dòng "l r k" (1 <= k <= r - l + 1)
// Output: với mỗi truy vấn, phần tử nhỏ thứ k trong a[l..r]
#include <bits/stdc++.h>
using namespace std;

const int MAXN = 200005;
const int MAXNODE = MAXN * 20;
int Lc[MAXNODE], Rc[MAXNODE], cnt[MAXNODE], nodes = 0;  // nút 0 là cây rỗng
int root[MAXN];

// Tạo phiên bản mới từ prev, thêm một phần tử tại vị trí pos
int update(int prev, int lo, int hi, int pos) {
    int cur = ++nodes;
    Lc[cur] = Lc[prev]; Rc[cur] = Rc[prev];  // dùng chung con với bản cũ
    cnt[cur] = cnt[prev] + 1;
    if (lo < hi) {
        int mid = (lo + hi) / 2;
        if (pos <= mid) Lc[cur] = update(Lc[prev], lo, mid, pos);
        else Rc[cur] = update(Rc[prev], mid + 1, hi, pos);
    }
    return cur;
}

// Nhỏ thứ k trong đoạn ứng với hiệu hai phiên bản v - u
int kth(int u, int v, int lo, int hi, int k) {
    if (lo == hi) return lo;
    int mid = (lo + hi) / 2;
    int t = cnt[Lc[v]] - cnt[Lc[u]];        // số phần tử rơi vào nửa trái
    if (k <= t) return kth(Lc[u], Lc[v], lo, mid, k);
    return kth(Rc[u], Rc[v], mid + 1, hi, k - t);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<int> a(n + 1);
    for (int i = 1; i <= n; i++) cin >> a[i];
    vector<int> vals(a.begin() + 1, a.end());  // nén giá trị về 1..m
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end());
    int m = vals.size();

    root[0] = 0;
    for (int i = 1; i <= n; i++) {
        int pos = lower_bound(vals.begin(), vals.end(), a[i]) - vals.begin() + 1;
        root[i] = update(root[i - 1], 1, m, pos);  // phiên bản i = tiền tố a[1..i]
    }
    while (q--) {
        int l, r, k;
        cin >> l >> r >> k;
        int pos = kth(root[l - 1], root[r], 1, m, k);
        cout << vals[pos - 1] << '\\n';
    }
    return 0;
}
`,
      explain:
        'Dựng `O(n log n)`, mỗi truy vấn `O(log n)`, bộ nhớ `O(n log n)` nút. Cây dựng trên miền giá trị đã nén, nên nhớ đổi vị trí lá về giá trị thật trước khi in.',
    },
  ],
};

export default content;
