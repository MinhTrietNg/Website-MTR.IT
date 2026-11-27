import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'sqrt-decomposition',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Chia căn giải các bài truy vấn đoạn, như tính tổng, đếm hay tìm min trên đoạn $[l, r]$, có xen kẽ cập nhật. Ta cắt mảng $n$ phần tử thành các **khối** liên tiếp, mỗi khối dài khoảng $B = \\sqrt{n}$, và lưu sẵn đáp án của từng khối.',
        },
        {
          type: 'p',
          text: 'Một đoạn $[l, r]$ bất kỳ gồm một phần lẻ ở khối đầu, một số khối nằm trọn trong đoạn và một phần lẻ ở khối cuối. Phần lẻ được duyệt từng phần tử, không quá $2B$ phần tử. Khối trọn lấy đáp án có sẵn, không quá $n/B$ khối. Chọn $B \\approx \\sqrt{n}$ thì mỗi truy vấn chỉ tốn $O(\\sqrt{n})$.',
        },
        {
          type: 'p',
          text: 'Ví dụ mảng $a = [2, 4, 1, 5, 3, 6, 2, 1, 4]$ với $B = 3$ chia thành ba khối $[2, 4, 1]$, $[5, 3, 6]$ và $[2, 1, 4]$, tổng các khối là 7, 14, 7. Đánh số từ 1, đoạn $[2, 8]$ gồm phần lẻ $4 + 1$, khối giữa có tổng 14 và phần lẻ $2 + 1$. Tổng đoạn là $5 + 14 + 3 = 22$.',
        },
        {
          type: 'p',
          text: '**Thuật toán Mo** dùng khi mọi truy vấn được cho trước (offline) và không có cập nhật. Ta sắp xếp truy vấn theo khối chứa $l$, cùng khối thì theo $r$ tăng dần. Sau đó trượt hai đầu $L$, $R$ của đoạn hiện tại từ truy vấn trước sang truy vấn sau, mỗi bước thêm hoặc bớt đúng một phần tử.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'p',
          text: 'Chia căn cho bài gán một phần tử, tính tổng đoạn:',
        },
        {
          type: 'steps',
          items: [
            'Chọn $B = \\sqrt{n}$. Phần tử $i$, đánh số từ 0, thuộc khối $\\lfloor i/B \\rfloor$. Ở đây $\\lfloor x \\rfloor$ là phần nguyên của $x$, tức làm tròn xuống; trong C++ là `i / B` với số nguyên không âm.',
            'Lưu vào `sum[k]` tổng các phần tử của khối $k$.',
            'Cập nhật điểm, gán $a[i]$ bằng $x$: chạy `sum[i / B] += x - a[i]` rồi `a[i] = x`, tốn $O(1)$.',
            'Truy vấn $[l, r]$: nếu $l$ và $r$ cùng khối thì cộng trực tiếp từng phần tử. Ngược lại cộng phần lẻ đầu, các `sum[k]` ở giữa và phần lẻ cuối. Mỗi truy vấn tốn $O(\\sqrt{n})$.',
          ],
        },
        {
          type: 'p',
          text: 'Thuật toán Mo:',
        },
        {
          type: 'steps',
          items: [
            'Sắp xếp truy vấn theo cặp $(\\lfloor l/B \\rfloor, r)$. Bắt đầu với đoạn rỗng `L = 0, R = -1`.',
            'Với mỗi truy vấn, trước hết mở rộng $R$ sang phải và $L$ sang trái bằng hàm `add`. Sau đó mới thu hẹp bằng hàm `removeAt`, rồi ghi đáp án vào đúng vị trí ban đầu của truy vấn.',
            'Tổng số bước trượt là $O((n + q)\\sqrt{n})$. Trong một khối, $R$ chỉ tăng nên đi tối đa $n$ bước. Còn $L$ mỗi truy vấn chỉ dịch trong phạm vi một khối, tối đa $B$ bước.',
          ],
        },
        {
          type: 'table',
          headers: ['Cách làm', 'Cập nhật', 'Truy vấn', 'Khi nào dùng'],
          rows: [
            ['Duyệt trâu', '$O(1)$', '$O(n)$', '$n$, $q$ nhỏ'],
            ['Chia căn', '$O(1)$ hoặc $O(\\sqrt{n})$', '$O(\\sqrt{n})$', 'Phép gộp khó cài bằng segment tree, cần code nhanh'],
            ['Mo (offline)', 'Không hỗ trợ', 'Tổng $O((n + q)\\sqrt{n})$', 'Đếm số giá trị phân biệt, tần suất trên đoạn'],
            ['Segment tree', '$O(\\log n)$', '$O(\\log n)$', 'Phép gộp có tính kết hợp, cần chạy nhanh'],
          ],
        },
        {
          type: 'p',
          text: 'Trong bảng, $\\log n$ là logarit cơ số 2 của $n$. Với $n = 10^5$ thì $\\log n$ khoảng 17, còn $\\sqrt{n}$ khoảng 316.',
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
          text: 'Với Mo, chỉ cần viết đúng hai hàm `add(i)` và `removeAt(i)` cập nhật đáp án hiện tại trong $O(1)$. Phần sắp xếp và trượt bài nào cũng giống nhau. Muốn nhanh hơn thì cho khối lẻ sắp $r$ tăng dần, khối chẵn sắp $r$ giảm dần.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Trong Mo phải **mở rộng trước, thu hẹp sau**. Làm ngược thì có lúc $L > R + 1$ và mảng đếm bị âm. Nhớ lưu chỉ số gốc của truy vấn để in đáp án đúng thứ tự. Giá trị lớn, tới $10^9$, phải nén trước khi dùng làm chỉ số mảng đếm.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Chia căn: gán một phần tử, tính tổng đoạn',
      source: `// Input: n q, dãy a[1..n], q dòng: "1 i x" (gán a[i] = x) hoặc "2 l r" (in tổng a[l..r])
// Output: mỗi truy vấn loại 2 in một dòng
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    int B = max(1, (int)sqrt(n));          // kích thước khối
    vector<long long> a(n), sum(n / B + 1, 0);
    for (int i = 0; i < n; i++) {
        cin >> a[i];
        sum[i / B] += a[i];                // phần tử i thuộc khối i / B
    }
    while (q--) {
        int type;
        cin >> type;
        if (type == 1) {
            int i; long long x;
            cin >> i >> x;
            i--;
            sum[i / B] += x - a[i];        // sửa tổng của khối chứa i
            a[i] = x;
        } else {
            int l, r;
            cin >> l >> r;
            l--; r--;
            long long res = 0;
            int bl = l / B, br = r / B;
            if (bl == br) {
                for (int i = l; i <= r; i++) res += a[i];
            } else {
                for (int i = l; i < (bl + 1) * B; i++) res += a[i];  // lẻ đầu
                for (int k = bl + 1; k < br; k++) res += sum[k];     // khối trọn
                for (int i = br * B; i <= r; i++) res += a[i];       // lẻ cuối
            }
            cout << res << '\\n';
        }
    }
    return 0;
}
`,
      explain:
        'Cập nhật tốn $O(1)$, truy vấn tốn $O(\\sqrt{n})$, cả chương trình $O(n + q \\sqrt{n})$. Dùng `long long` cho tổng, và chú ý khối cuối có thể ngắn hơn $B$.',
    },
    {
      title: 'Thuật toán Mo: đếm số giá trị phân biệt trên đoạn',
      source: `// Input: n q, dãy a[1..n] (a[i] <= 1e9), q dòng "l r"
// Output: với mỗi truy vấn, số giá trị khác nhau trong a[l..r]
#include <bits/stdc++.h>
using namespace std;

int n, q, B, cur = 0;
vector<int> a, cnt;

void add(int i) { if (cnt[a[i]]++ == 0) cur++; }     // giá trị mới xuất hiện
void removeAt(int i) { if (--cnt[a[i]] == 0) cur--; } // giá trị biến mất

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> q;
    a.resize(n);
    for (auto &x : a) cin >> x;
    vector<int> vals(a);                       // nén giá trị về 0..n-1
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end());
    for (auto &x : a) x = lower_bound(vals.begin(), vals.end(), x) - vals.begin();
    cnt.assign(vals.size(), 0);

    B = max(1, (int)sqrt(n));
    vector<array<int, 3>> qs(q);               // {l, r, chỉ số gốc}
    for (int i = 0; i < q; i++) {
        cin >> qs[i][0] >> qs[i][1];
        qs[i][0]--; qs[i][1]--;
        qs[i][2] = i;
    }
    sort(qs.begin(), qs.end(), [](const array<int, 3> &x, const array<int, 3> &y) {
        if (x[0] / B != y[0] / B) return x[0] / B < y[0] / B;
        return x[1] < y[1];
    });

    vector<int> ans(q);
    int L = 0, R = -1;                         // đoạn hiện tại đang rỗng
    for (auto &[l, r, id] : qs) {
        while (R < r) add(++R);                // mở rộng trước
        while (L > l) add(--L);
        while (R > r) removeAt(R--);           // thu hẹp sau
        while (L < l) removeAt(L++);
        ans[id] = cur;
    }
    for (int i = 0; i < q; i++) cout << ans[i] << '\\n';
    return 0;
}
`,
      explain:
        'Độ phức tạp là $O(n \\log n + q \\log q + (n + q)\\sqrt{n})$. Chỉ dùng được khi biết hết truy vấn từ đầu và hai hàm `add`, `removeAt` chạy trong $O(1)$.',
    },
  ],
};

export default content;
