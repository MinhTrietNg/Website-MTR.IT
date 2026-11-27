import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'fenwick-tree',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán: mảng `a[1..n]` vừa bị **cộng thêm vào một phần tử**, vừa bị hỏi **tổng tiền tố** `a[1] + ... + a[i]`. Mảng cộng dồn trả lời nhanh nhưng cập nhật chậm `O(n)`. Cây Fenwick (BIT) làm cả hai việc trong `O(log n)`.',
        },
        {
          type: 'p',
          text: 'Chìa khóa là `lowbit(i) = i & (-i)`: giá trị của bit 1 thấp nhất của `i`. Ô `t[i]` lưu tổng của đoạn `(i - lowbit(i), i]`. Ví dụ `t[6]` lưu `a[5] + a[6]` vì `lowbit(6) = 2`; `t[8]` lưu `a[1..8]`.',
        },
        {
          type: 'p',
          text: 'Tính tổng tiền tố 7: `t[7] + t[6] + t[4]` (mỗi bước bỏ bit thấp nhất: 7 → 6 → 4 → 0). Cộng vào `a[3]`: sửa `t[3], t[4], t[8]` (mỗi bước cộng thêm bit thấp nhất: 3 → 4 → 8). Mỗi đường đi dài không quá `log n` bước.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'table',
          headers: ['i', 'lowbit(i)', 't[i] quản lý đoạn'],
          rows: [
            ['1', '1', '[1, 1]'],
            ['2', '2', '[1, 2]'],
            ['3', '1', '[3, 3]'],
            ['4', '4', '[1, 4]'],
            ['5', '1', '[5, 5]'],
            ['6', '2', '[5, 6]'],
            ['7', '1', '[7, 7]'],
            ['8', '8', '[1, 8]'],
          ],
        },
        {
          type: 'steps',
          items: [
            '**Cập nhật điểm** `add(i, v)`: trong khi `i ≤ n`: `t[i] += v; i += i & -i`.',
            '**Tổng tiền tố** `sum(i)`: trong khi `i > 0`: `res += t[i]; i -= i & -i`. Tổng đoạn `[l, r] = sum(r) - sum(l - 1)`.',
            '**Đếm nghịch thế** (cặp `i < j`, `a[i] > a[j]`): rời rạc hóa giá trị về `1..m`, duyệt từ trái sang; với mỗi `a[j]`, số phần tử đứng trước lớn hơn nó là `j - 1 - sum(a[j])`; sau đó `add(a[j], 1)`.',
            '**Cập nhật đoạn, hỏi điểm**: dựng BIT trên mảng hiệu. Cộng `v` vào `[l, r]` là `add(l, v)` và `add(r + 1, -v)`; giá trị `a[i]` chính là `sum(i)`.',
            '**Tìm vị trí thứ k** (BIT đếm, mọi giá trị không âm): đi từ bước nhảy `2^LOG` giảm dần, nếu `pos + step ≤ n` và `t[pos + step] < k` thì `k -= t[pos + step]; pos += step`. Đáp án `pos + 1`, mất `O(log n)`.',
          ],
        },
        {
          type: 'table',
          headers: ['Mở rộng', 'Cách làm', 'Độ phức tạp'],
          rows: [
            ['Cộng đoạn, tổng đoạn', 'Hai BIT `B1`, `B2`; tổng tiền tố `p` = `sum1(p) * p - sum2(p)`', '`O(log n)`'],
            ['BIT 2D', 'Hai vòng lặp lồng nhau theo hàng và cột', '`O(log n · log m)`'],
          ],
        },
        {
          type: 'p',
          text: 'Ví dụ đếm nghịch thế `a = [3, 1, 2]`: gặp 3 có 0 số lớn hơn đứng trước; gặp 1 có `1 - sum(1) = 1`; gặp 2 có `2 - sum(2) = 2 - 1 = 1`. Tổng **2** nghịch thế: (3,1) và (3,2).',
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
          text: 'BIT ngắn, ít lỗi và chạy nhanh hơn segment tree. Hãy thuộc lòng hai vòng `for` của `add` và `sum`. Dùng `long long` cho số nghịch thế: với `n = 2·10^5` có thể tới khoảng `2·10^10`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'BIT phải **đánh số từ 1**: `add(0, v)` làm vòng lặp chạy mãi vì `lowbit(0) = 0`. Khi rời rạc hóa, các giá trị bằng nhau phải nhận cùng một hạng, nếu không sẽ đếm nhầm cặp bằng nhau là nghịch thế. BIT chỉ hợp với phép có phép ngược (tổng, XOR); min/max trên đoạn bất kỳ thì dùng segment tree. Ngoại lệ hay gặp: BIT vẫn làm được **max tiền tố** nếu mỗi vị trí chỉ được cập nhật tăng (ví dụ DP dãy con tăng dài nhất `O(n log n)`: `upd(i, v)` gán `t[j] = max(t[j], v)` dọc đường đi lên).',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đếm nghịch thế bằng BIT + rời rạc hóa',
      source: `#include <bits/stdc++.h>
using namespace std;

// Input: n, rồi dãy a[1..n] (|a[i]| <= 1e9)
// Output: số cặp i < j mà a[i] > a[j]
int m;
vector<int> t;

void add(int i, int v) {
    for (; i <= m; i += i & -i) t[i] += v;
}

int sum(int i) {
    int res = 0;
    for (; i > 0; i -= i & -i) res += t[i];
    return res;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;

    // rời rạc hóa: giá trị bằng nhau nhận cùng hạng 1..m
    vector<long long> vals = a;
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end());
    m = vals.size();
    t.assign(m + 1, 0);

    long long inv = 0;
    for (int j = 0; j < n; j++) {
        int r = lower_bound(vals.begin(), vals.end(), a[j]) - vals.begin() + 1;
        // số phần tử đã gặp (j cái) trừ số phần tử <= a[j]
        inv += j - sum(r);
        add(r, 1);
    }
    cout << inv << "\\n";
    return 0;
}
`,
      explain:
        'Thời gian `O(n log n)` cho cả rời rạc hóa và BIT, bộ nhớ `O(n)`. Biến `inv` phải là `long long` vì số nghịch thế có thể vượt `2^31`.',
    },
    {
      title: 'BIT đủ bộ: dựng O(n), tìm vị trí thứ k, cộng đoạn và tổng đoạn',
      source: `// Input: n q; a[1..n] (a[i] >= 0); q truy vấn:
// "1 l r v": cộng v vào a[l..r]      "2 l r": in tổng a[l..r]
// "3 k":     in vị trí p nhỏ nhất có a[1] + ... + a[p] >= k (n + 1 nếu không có)
#include <bits/stdc++.h>
using namespace std;

struct BIT {
    int n;
    vector<long long> t;
    void init(const vector<long long>& a) { // dựng O(n), a đánh số từ 1
        n = (int)a.size() - 1;
        t.assign(n + 1, 0);
        for (int i = 1; i <= n; i++) {
            t[i] += a[i];
            int j = i + (i & -i);
            if (j <= n) t[j] += t[i];         // đẩy lên nút cha một lần
        }
    }
    void add(int i, long long v) { for (; i <= n; i += i & -i) t[i] += v; }
    long long sum(int i) { long long s = 0; for (; i > 0; i -= i & -i) s += t[i]; return s; }
    int kth(long long k) { // cần mọi phần tử >= 0 để tổng tiền tố không giảm
        int pos = 0;
        for (int s = 1 << __lg(max(n, 1)); s; s >>= 1)
            if (pos + s <= n && t[pos + s] < k) { pos += s; k -= t[pos]; }
        return pos + 1;
    }
};

int n, q;
BIT B1, B2; // tổng tiền tố S(p) = sum1(p) * p - sum2(p)

void rangeAdd(int l, int r, long long v) {
    B1.add(l, v);     B1.add(r + 1, -v);
    B2.add(l, v * (l - 1)); B2.add(r + 1, -v * r);
}
long long prefix(int p) { return B1.sum(p) * p - B2.sum(p); }

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> q;
    vector<long long> a(n + 1, 0), zero(n + 2, 0);
    for (int i = 1; i <= n; i++) cin >> a[i];
    B1.init(zero); B2.init(zero);             // kích thước n + 1 để add(r + 1) an toàn
    BIT P; P.init(a);                         // BIT thường cho truy vấn kth
    for (int i = 1; i <= n; i++) rangeAdd(i, i, a[i]);
    while (q--) {
        int t;
        cin >> t;
        if (t == 1) {
            int l, r; long long v;
            cin >> l >> r >> v;
            rangeAdd(l, r, v);
            for (int i = l; i <= r; i++) P.add(i, v); // chỉ để minh họa kth, O(len log n)
        } else if (t == 2) {
            int l, r;
            cin >> l >> r;
            cout << prefix(r) - prefix(l - 1) << "\\n";
        } else {
            long long k;
            cin >> k;
            cout << P.kth(k) << "\\n";
        }
    }
    return 0;
}
`,
      explain:
        '`init` dựng BIT trong `O(n)` thay vì gọi `add` `n` lần. `kth` đi xuống theo lũy thừa của 2 trong `O(log n)`, chỉ đúng khi mọi phần tử không âm (dùng cho List Removals: mỗi vị trí còn lại mang giá trị 1, xóa thì `add(p, -1)`). Cộng đoạn, tổng đoạn dùng hai BIT theo công thức `S(p) = sum1(p)·p - sum2(p)`: cộng `v` trên `[l, r]` là `B1: +v tại l, -v tại r+1` và `B2: +v·(l-1) tại l, -v·r tại r+1`. Mỗi thao tác `O(log n)`.',
    },
  ],
};

export default content;
