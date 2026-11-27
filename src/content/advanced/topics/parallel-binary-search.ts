import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'parallel-binary-search',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài mẫu: có `k` cập nhật theo thứ tự thời gian (cộng `v` vào đoạn `[l, r]`) và `q` truy vấn "sớm nhất sau cập nhật thứ mấy thì `a[p] >= need`?". Với **một** truy vấn, ta chặt nhị phân thời điểm `t`, mỗi lần kiểm tra phải mô phỏng lại `t` cập nhật — tốn `O(k log n)` mỗi lần. Làm riêng cho `q` truy vấn thì quá chậm.',
        },
        {
          type: 'p',
          text: 'Tìm kiếm nhị phân song song: cho **mọi truy vấn cùng chặt nhị phân một lúc**. Mỗi vòng, mỗi truy vấn có khoảng `[lo, hi]` và điểm giữa `mid` riêng. Ta mô phỏng các cập nhật **một lần** từ 1 tới `k`; ngay sau cập nhật thứ `t`, kiểm tra mọi truy vấn có `mid == t`. Sau khoảng `log k` vòng, mọi khoảng đều thu về một điểm.',
        },
        {
          type: 'p',
          text: 'Ví dụ `n = 5`, cập nhật: (1) `[1, 3] += 2`, (2) `[2, 5] += 1`, (3) `[1, 5] += 3`. Truy vấn `p = 2, need = 3`: sau (1) `a[2] = 2`, sau (2) `a[2] = 3` → đáp án **2**. Truy vấn `p = 1, need = 6`: sau (3) `a[1] = 5` vẫn chưa đủ → **-1**.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Mỗi truy vấn `i` giữ `lo[i] = 1`, `hi[i] = k + 1` (giá trị `k + 1` nghĩa là "không bao giờ đạt").',
            'Mỗi vòng: gom các truy vấn có `lo < hi` theo `mid = (lo + hi) / 2` (sắp xếp hoặc dùng danh sách theo `mid`).',
            'Xóa BIT về 0. Lần lượt áp dụng cập nhật `t = 1..k`; sau mỗi cập nhật, kiểm tra các truy vấn có `mid == t`: nếu đạt điều kiện thì `hi = mid`, ngược lại `lo = mid + 1`.',
            'Lặp lại cho tới khi không còn truy vấn nào có `lo < hi` (khoảng `log k` vòng). Đáp án là `lo`, hoặc `-1` nếu `lo == k + 1`.',
          ],
        },
        {
          type: 'table',
          headers: ['Vòng', 'Truy vấn (p=2, need=3): [lo, hi] → mid', 'Kiểm tra', 'Khoảng mới'],
          rows: [
            ['1', '`[1, 4]` → 2', 'sau (2): `a[2] = 3 >= 3`', '`[1, 2]`'],
            ['2', '`[1, 2]` → 1', 'sau (1): `a[2] = 2 < 3`', '`[2, 2]`'],
            ['3', 'đã chốt', '—', 'đáp án 2'],
          ],
        },
        {
          type: 'p',
          text: 'Mỗi vòng tốn `O((k + q) log n)` (BIT cho cập nhật và truy vấn), có `O(log k)` vòng. Tổng quát với miền đáp án cỡ `C`: `O((n + q) log n log C)`. Thay BIT bằng DSU khi cập nhật là "nối hai đỉnh".',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Dấu hiệu nhận biết',
          text: 'Mỗi truy vấn riêng lẻ chặt nhị phân được (tính chất đơn điệu theo thời gian/giá trị), các cập nhật giống nhau cho mọi truy vấn, và đề cho phép làm offline. Bài kinh điển: "Meteors" (POI), truy vấn phần tử nhỏ thứ k trên đoạn, thời điểm sớm nhất hai đỉnh liên thông.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Phải **xóa sạch** BIT/DSU ở đầu mỗi vòng. Giá trị tích lũy dễ tràn `int`: dùng `long long`, và có thể dừng sớm khi tổng đã vượt `need`. Quên giá trị "không bao giờ đạt" (`k + 1`) khiến truy vấn vô nghiệm bị gán nhầm đáp án `k`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Thời điểm sớm nhất a[p] >= need (tìm kiếm nhị phân song song)',
      source: `// Input: n k q; k dòng "l r v" (cộng v vào a[l..r]); q dòng "p need"
// Output: với mỗi truy vấn, cập nhật sớm nhất làm a[p] >= need, hoặc -1
#include <bits/stdc++.h>
using namespace std;

int n;
vector<long long> bit;
void add(int i, long long v) { for (; i <= n; i += i & -i) bit[i] += v; }
long long get(int i) { long long s = 0; for (; i > 0; i -= i & -i) s += bit[i]; return s; }

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int k, q;
    cin >> n >> k >> q;
    vector<int> L(k + 1), R(k + 1);
    vector<long long> V(k + 1);
    for (int t = 1; t <= k; t++) cin >> L[t] >> R[t] >> V[t];
    vector<int> p(q), lo(q, 1), hi(q, k + 1);
    vector<long long> need(q);
    for (int i = 0; i < q; i++) cin >> p[i] >> need[i];

    bool changed = true;
    while (changed) {
        changed = false;
        vector<vector<int>> atMid(k + 1); // atMid[t]: truy vấn cần kiểm tra sau cập nhật t
        for (int i = 0; i < q; i++)
            if (lo[i] < hi[i]) { atMid[(lo[i] + hi[i]) / 2].push_back(i); changed = true; }
        if (!changed) break;
        bit.assign(n + 2, 0); // xóa sạch BIT mỗi vòng
        for (int t = 1; t <= k; t++) {
            add(L[t], V[t]);       // cộng đoạn = hai điểm trên mảng hiệu
            add(R[t] + 1, -V[t]);
            for (int i : atMid[t]) {
                if (get(p[i]) >= need[i]) hi[i] = t;
                else lo[i] = t + 1;
            }
        }
    }
    for (int i = 0; i < q; i++) cout << (lo[i] == k + 1 ? -1 : lo[i]) << '\\n';
    return 0;
}
`,
      explain: 'Có `O(log k)` vòng, mỗi vòng `O((k + q) log n)`, bộ nhớ `O(n + k + q)`. Mid luôn nằm trong `[1, k]` vì `lo < hi <= k + 1`, nên mảng `atMid` không bị tràn chỉ số.',
    },
  ],
};

export default content;
