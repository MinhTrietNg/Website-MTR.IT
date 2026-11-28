import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'fenwick-tree',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán: mảng $a[1..n]$ vừa bị cộng thêm vào một phần tử, vừa bị hỏi tổng tiền tố $a[1] + a[2] + \\cdots + a[i]$. Mảng cộng dồn trả lời nhanh nhưng mỗi lần cập nhật tốn $O(n)$. **Cây Fenwick** (BIT) làm cả hai việc trong $O(\\log n)$, vì mỗi thao tác chỉ đi qua khoảng $\\log n$ ô. Số $\\log n$ (cơ số 2) gần bằng số chữ số của $n$ khi viết ở hệ nhị phân, cỡ 17 với $n = 10^5$.',
        },
        {
          type: 'p',
          text: 'Cây dựa trên hàm `lowbit(i) = i & -i`, cho giá trị của bit 1 thấp nhất của $i$. Ô $t[i]$ lưu tổng của đoạn $(i - \\operatorname{lowbit}(i), i]$, tức các chỉ số từ $i - \\operatorname{lowbit}(i) + 1$ đến $i$. Ví dụ $\\operatorname{lowbit}(6) = 2$ nên $t[6] = a[5] + a[6]$. Còn $\\operatorname{lowbit}(8) = 8$ nên $t[8]$ là tổng của cả $a[1..8]$.',
        },
        {
          type: 'p',
          text: 'Tổng tiền tố đến 7 bằng $t[7] + t[6] + t[4]$, vì mỗi bước bỏ đi bit 1 thấp nhất của chỉ số: 7, 6, 4 rồi về 0. Khi cộng vào $a[3]$, ta sửa $t[3]$, $t[4]$ và $t[8]$, vì mỗi bước cộng thêm bit 1 thấp nhất: 3, 4 rồi 8. Mỗi đường đi dài không quá $\\log n$ bước.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'table',
          headers: ['$i$', '$\\operatorname{lowbit}(i)$', 'Đoạn do $t[i]$ quản lý'],
          rows: [
            ['1', '1', '$[1, 1]$'],
            ['2', '2', '$[1, 2]$'],
            ['3', '1', '$[3, 3]$'],
            ['4', '4', '$[1, 4]$'],
            ['5', '1', '$[5, 5]$'],
            ['6', '2', '$[5, 6]$'],
            ['7', '1', '$[7, 7]$'],
            ['8', '8', '$[1, 8]$'],
          ],
        },
        {
          type: 'steps',
          items: [
            '**Cập nhật điểm** `add(i, v)`: trong khi $i \\le n$, chạy `t[i] += v; i += i & -i`.',
            '**Tổng tiền tố** `sum(i)`: trong khi $i > 0$, chạy `res += t[i]; i -= i & -i`. Gọi $S(i)$ là giá trị hàm này trả về; khi đó tổng đoạn $[l, r]$ bằng $S(r) - S(l - 1)$.',
            '**Đếm nghịch thế**, tức đếm số cặp $i < j$ mà $a[i] > a[j]$: rời rạc hóa giá trị về các số từ 1 đến $m$ rồi duyệt từ trái sang. Với mỗi $a[j]$, số phần tử đứng trước và lớn hơn nó là $j - 1 - S(a[j])$. Sau đó gọi `add(a[j], 1)`.',
            '**Cập nhật đoạn, hỏi điểm**: dựng BIT trên mảng hiệu. Cộng $v$ vào đoạn $[l, r]$ là gọi `add(l, v)` và `add(r + 1, -v)`. Khi đó giá trị $a[i]$ bằng $S(i)$.',
            '**Tìm vị trí thứ $k$** trên BIT đếm, khi mọi giá trị không âm. Thử bước nhảy $\\mathit{step}$ từ lũy thừa của 2 lớn nhất không vượt quá $n$, giảm dần. Nếu $\\mathit{pos} + \\mathit{step} \\le n$ và $t[\\mathit{pos} + \\mathit{step}] < k$ thì chạy `k -= t[pos + step]; pos += step`. Đáp án là $\\mathit{pos} + 1$, tốn $O(\\log n)$.',
          ],
        },
        {
          type: 'table',
          headers: ['Mở rộng', 'Cách làm', 'Độ phức tạp'],
          rows: [
            ['Cộng đoạn, tổng đoạn', 'Hai BIT `B1`, `B2`; gọi $S_1(i)$, $S_2(i)$ là tổng tiền tố của chúng, khi đó tổng $a[1..i]$ bằng $S_1(i) \\cdot i - S_2(i)$', '$O(\\log n)$'],
            ['BIT 2D', 'Hai vòng lặp lồng nhau theo hàng và cột', '$O(\\log n \\log m)$'],
          ],
        },
        {
          type: 'p',
          text: 'Ví dụ đếm nghịch thế với $a = [3, 1, 2]$: gặp 3 thì chưa có số nào đứng trước. Gặp 1, có $1 - S(1) = 1 - 0 = 1$ số lớn hơn đứng trước. Gặp 2, có $2 - S(2) = 2 - 1 = 1$ số. Tổng cộng 2 nghịch thế là $(3, 1)$ và $(3, 2)$.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'p',
          text: 'BIT chỉ hợp với phép có phép ngược như tổng, XOR. Min, max trên đoạn bất kỳ thì dùng segment tree. Ngoại lệ hay gặp là max tiền tố khi mỗi vị trí chỉ được cập nhật tăng, ví dụ quy hoạch động dãy con tăng dài nhất trong $O(n \\log n)$. Khi đó `upd(i, v)` gán `t[j] = max(t[j], v)` dọc đường đi lên.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo cài đặt',
          text: 'BIT ngắn, ít lỗi và chạy nhanh hơn segment tree. Nên thuộc lòng hai vòng `for` của `add` và `sum`. Số nghịch thế cần kiểu `long long`, vì với $n = 2 \\cdot 10^5$ nó có thể tới khoảng $2 \\cdot 10^{10}$.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'BIT phải **đánh số từ 1**: lời gọi `add(0, v)` làm vòng lặp chạy mãi vì `lowbit(0) = 0`. Khi rời rạc hóa, các giá trị bằng nhau phải nhận cùng một hạng. Nếu không, cặp bằng nhau sẽ bị đếm nhầm là nghịch thế.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đếm nghịch thế bằng BIT và rời rạc hóa',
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
        'Cả rời rạc hóa và BIT chạy trong $O(n \\log n)$, bộ nhớ $O(n)$. Biến `inv` phải là `long long` vì số nghịch thế có thể vượt $2^{31}$.',
    },
    {
      title: 'BIT đủ bộ: dựng O(n), tìm vị trí thứ k, cộng đoạn và tổng đoạn',
      source: `// Input: n q; a[1..n] (a[i] >= 0); q truy vấn:
// "1 l r v": cộng v vào a[l..r] (v >= 0 để kth luôn đúng)      "2 l r": in tổng a[l..r]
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
        'Hàm `init` dựng BIT trong $O(n)$, nhanh hơn gọi `add` $n$ lần, còn hàm `kth` đi xuống theo lũy thừa của 2 trong $O(\\log n)$. Hàm `kth` chỉ đúng khi mọi phần tử luôn không âm, như ở bài List Removals: mỗi vị trí còn lại mang 1, xóa thì gọi `add(p, -1)`. Vì gộp hai bài, truy vấn loại 1 cập nhật `P` từng phần tử nên tốn $O((r - l + 1) \\log n)$. Ở bài cộng đoạn, tổng đoạn, hàm `prefix(p)` trả về tổng $a[1..p]$ bằng $S_1(p) \\cdot p - S_2(p)$, với $S_1$, $S_2$ là tổng tiền tố của `B1`, `B2`; mỗi thao tác $O(\\log n)$. Cộng $v$ trên $[l, r]$ nghĩa là `B1` nhận $+v$ tại $l$ và $-v$ tại $r + 1$, còn `B2` nhận $v \\cdot (l - 1)$ tại $l$ và $-v \\cdot r$ tại $r + 1$.',
    },
  ],
};

export default content;
