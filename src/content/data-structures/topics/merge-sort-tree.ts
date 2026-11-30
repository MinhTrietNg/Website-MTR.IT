import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'merge-sort-tree',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Cây sắp xếp trộn** (merge sort tree) là cây phân đoạn (segment tree) mà mỗi nút lưu mọi phần tử của đoạn nó quản lý, đã sắp tăng dần. Nút lá giữ một phần tử. Nút trong lưu kết quả trộn hai dãy của hai con, giống hệt bước trộn của sắp xếp trộn.',
        },
        {
          type: 'p',
          text: 'Bài toán gốc cho dãy $a[1..n]$ và nhiều truy vấn, mỗi truy vấn hỏi đoạn $a[l..r]$ có bao nhiêu phần tử không vượt quá $k$. Đoạn $[l, r]$ được chia thành $O(\\log n)$ nút nằm trọn bên trong, với $\\log n$ là logarit cơ số 2 của $n$. Dãy ở mỗi nút đã sắp, nên số phần tử $\\le k$ của nút đó tìm được bằng một lần tìm kiếm nhị phân.',
        },
        {
          type: 'p',
          text: 'Các nút cùng một tầng chia nhau các vị trí từ 1 đến $n$, nên mỗi tầng chứa đúng $n$ phần tử. Cây có khoảng $\\log n + 1$ tầng, vậy bộ nhớ là $O(n \\log n)$. Với $n = 2 \\cdot 10^5$ cây có 19 tầng, nhưng tầng cuối chưa đầy, nên tổng cộng khoảng $3{,}7 \\cdot 10^6$ số nguyên 32 bit, gần 15 MB.',
        },
        {
          type: 'p',
          text: 'Đó mới là phần dữ liệu. Mảng `vector<int> t[4 * MAXN]` trong code mẫu có $8 \\cdot 10^5$ ô, mỗi `vector` rỗng đã chiếm 24 byte, tức khoảng 19 MB. Cộng lại khoảng 34 MB; tính thêm phụ phí cấp phát của từng `vector`, đo thực tế được khoảng 40 MB. Mức này vẫn dưới giới hạn 256 MB thường gặp, nhưng với đề cho 64 MB thì nên ước lượng kỹ.',
        },
        {
          type: 'p',
          text: 'Ví dụ $a = [5, 2, 6, 1, 4, 3, 2, 7]$. Nút gốc lưu $[1, 2, 2, 3, 4, 5, 6, 7]$. Hai con của gốc lưu $[1, 2, 5, 6]$ cho vị trí 1 đến 4 và $[2, 3, 4, 7]$ cho vị trí 5 đến 8. Tầng kế tiếp lưu $[2, 5]$, $[1, 6]$, $[3, 4]$ và $[2, 7]$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Dựng cây đệ quy như segment tree thường. Ở lá ứng với vị trí $i$, dãy $t[v]$ chỉ gồm $a[i]$. Ở nút trong, dựng hai con trước rồi trộn $t[2v]$ và $t[2v + 1]$ vào $t[v]$ bằng `std::merge`, tốn thời gian bằng độ dài đoạn.',
            'Mỗi tầng trộn tổng cộng $n$ phần tử, nên dựng cả cây tốn $O(n \\log n)$.',
            'Truy vấn trên nút $v$ quản lý đoạn $[\\mathit{lo}, \\mathit{hi}]$: nếu đoạn này không giao $[l, r]$ thì trả về 0. Nếu nó nằm trọn trong $[l, r]$ thì trả về số phần tử $\\le k$ của $t[v]$, tính bằng `upper_bound`. Các trường hợp còn lại gọi xuống hai con rồi cộng hai kết quả.',
            'Mỗi tầng có không quá hai nút nằm trọn được lấy, nên một truy vấn dùng $O(\\log n)$ nút. Mỗi nút tốn một lần tìm kiếm nhị phân $O(\\log n)$, vậy một truy vấn tốn $O(\\log^2 n)$, với $\\log^2 n$ là $(\\log n)^2$.',
          ],
        },
        {
          type: 'p',
          text: 'Chạy tay truy vấn $l = 2$, $r = 7$, $k = 3$ trên ví dụ ở phần trước. Đoạn $[2, 7]$ được chia thành bốn nút nằm trọn bên trong:',
        },
        {
          type: 'table',
          headers: ['Nút (đoạn)', 'Phần tử gốc', 'Dãy đã sắp', 'Số phần tử $\\le 3$'],
          rows: [
            ['$[2, 2]$', '2', '2', '1'],
            ['$[3, 4]$', '6, 1', '1, 6', '1'],
            ['$[5, 6]$', '4, 3', '3, 4', '1'],
            ['$[7, 7]$', '2', '2', '1'],
            ['Tổng', '—', '—', '**4**'],
          ],
        },
        {
          type: 'p',
          text: 'Hai nút $[1, 1]$ và $[8, 8]$ nằm ngoài đoạn nên trả về 0. Đếm trực tiếp trên $a[2..7] = [2, 6, 1, 4, 3, 2]$ cũng được bốn phần tử $\\le 3$ là 2, 1, 3 và 2.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'list',
          items: [
            '**Xử lý offline bằng cây Fenwick**: khi đọc được mọi truy vấn trước, sắp các phần tử và các truy vấn theo giá trị tăng dần. Thêm dần những vị trí có $a[i] \\le k$ vào cây Fenwick rồi đếm trên $[l, r]$. Cách này tốn $O((n + q) \\log n)$ thời gian và $O(n)$ bộ nhớ, nhẹ hơn cây sắp xếp trộn.',
            '**Segment tree bền vững**: cũng trả lời trực tuyến với $O(\\log n)$ mỗi truy vấn, và tìm thẳng được phần tử nhỏ thứ $k$ trên đoạn. Đổi lại code dài hơn và cần khoảng $20n$ nút.',
            '**Cây sắp xếp trộn**: hợp khi truy vấn bắt buộc trực tuyến, ví dụ $l$, $r$, $k$ được mã hóa bằng đáp án trước. Cấu trúc này cũng hợp khi cần code ngắn, hoặc khi mỗi nút lưu thêm mảng cộng dồn theo thứ tự giá trị để tính tổng các phần tử $\\le k$.',
            '**Giới hạn**: bản lưu `vector` không cập nhật được. Đổi một phần tử buộc phải sửa dãy của $O(\\log n)$ nút, và chèn, xóa trong các dãy đó tốn tổng cộng $O(n)$. Bài có cập nhật điểm cần cách khác, như chia căn. Cũng có thể thay mỗi `vector` bằng một ordered set của pb_ds để vừa chèn, xóa vừa đếm thứ hạng.',
          ],
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo cài đặt',
          text: 'Mỗi nút là một `vector<int>`, dựng bằng `merge` của thư viện chuẩn. Dùng `upper_bound` để đếm phần tử $\\le k$ và `lower_bound` để đếm phần tử $< k$. Đếm phần tử lớn hơn $k$ thì lấy $r - l + 1$ trừ đi kết quả. Kỹ thuật fractional cascading đưa truy vấn về $O(\\log n)$, nhưng hiếm khi cần trong giới hạn thi.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Nhầm `lower_bound` với `upper_bound` làm sai đúng những phần tử bằng $k$, nên luôn thử với dữ liệu có giá trị trùng. Không tìm kiếm nhị phân trên nút cắt dở, vì dãy của nút đó chứa cả phần tử ngoài $[l, r]$. Mảng các `vector` cần kích thước $4n$ như segment tree thường.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đếm số phần tử ≤ k trên đoạn bằng cây sắp xếp trộn',
      source: `// Input: n q, dãy a[1..n] (|a[i]| <= 1e9), q dòng "l r k" (1 <= l <= r <= n, |k| <= 1e9)
// Output: với mỗi truy vấn, số phần tử a[i] <= k với l <= i <= r
#include <bits/stdc++.h>
using namespace std;

const int MAXN = 200005;
int n, q, a[MAXN];
vector<int> t[4 * MAXN];  // t[v]: các phần tử của đoạn nút v quản lý, đã sắp

// Dựng cây: nút trong là kết quả trộn dãy của hai con
void build(int v, int lo, int hi) {
    if (lo == hi) {
        t[v] = {a[lo]};
        return;
    }
    int mid = (lo + hi) / 2;
    build(2 * v, lo, mid);
    build(2 * v + 1, mid + 1, hi);
    t[v].resize(hi - lo + 1);
    merge(t[2 * v].begin(), t[2 * v].end(),
          t[2 * v + 1].begin(), t[2 * v + 1].end(), t[v].begin());
}

// Đếm số phần tử <= k trong a[l..r]
int query(int v, int lo, int hi, int l, int r, int k) {
    if (r < lo || hi < l) return 0;  // không giao
    if (l <= lo && hi <= r)          // nằm trọn: tìm kiếm nhị phân
        return upper_bound(t[v].begin(), t[v].end(), k) - t[v].begin();
    int mid = (lo + hi) / 2;
    return query(2 * v, lo, mid, l, r, k) + query(2 * v + 1, mid + 1, hi, l, r, k);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> q;
    for (int i = 1; i <= n; i++) cin >> a[i];
    build(1, 1, n);
    while (q--) {
        int l, r, k;
        cin >> l >> r >> k;
        cout << query(1, 1, n, l, r, k) << '\\n';
    }
    return 0;
}
`,
      explain:
        'Dựng cây tốn $O(n \\log n)$ thời gian và bộ nhớ, mỗi truy vấn tốn $O(\\log^2 n)$. Đổi `upper_bound` thành `lower_bound` thì chương trình đếm các phần tử nhỏ hơn hẳn $k$.',
    },
  ],
};

export default content;
