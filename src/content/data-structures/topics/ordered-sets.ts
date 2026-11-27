import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'ordered-sets',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '`set`, `multiset`, `map` giống một cuốn sổ **luôn tự xếp theo thứ tự**. Thêm, xóa, tìm đều tốn `O(log n)`. `set` không cho trùng, `multiset` cho trùng, `map` lưu cặp khóa và giá trị.',
        },
        {
          type: 'p',
          text: 'Khi giá trị tới `10^9`, ta không thể làm mảng đếm `cnt[10^9]`. Dùng `map<int,int> cnt` rồi `cnt[x]++`: chỉ những giá trị thật sự xuất hiện mới tốn bộ nhớ.',
        },
        {
          type: 'p',
          text: 'Vì dữ liệu đã sắp xếp, ta tìm được phần tử **gần nhất**. Ví dụ tập `{5, 10}` và `x = 8`: số nhỏ nhất `>= 8` là 10, số lớn nhất `< 8` là 5. Vì `10 - 8 = 2 < 8 - 5 = 3` nên số gần nhất là 10.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'table',
          headers: ['Cú pháp', 'Ý nghĩa'],
          rows: [
            ['`s.lower_bound(x)`', 'Iterator tới phần tử nhỏ nhất `>= x` (hoặc `s.end()`)'],
            ['`s.upper_bound(x)`', 'Iterator tới phần tử nhỏ nhất `> x`'],
            ['`prev(it)`', 'Phần tử đứng ngay trước; chỉ gọi khi `it != s.begin()`'],
            ['`ms.erase(ms.find(x))`', 'Xóa **một** bản sao của `x` trong multiset'],
            ['`ms.erase(x)`', 'Xóa **tất cả** bản sao của `x`'],
            ['`ms.count(x)`', 'Số bản sao, tốn `O(log n + số bản sao)`'],
          ],
        },
        {
          type: 'steps',
          items: [
            '**Tìm gần nhất:** `it = s.lower_bound(x)`. Ứng viên 1 là `*it` nếu `it != s.end()`.',
            'Ứng viên 2 là `*prev(it)` nếu `it != s.begin()`. So hai khoảng cách, lấy cái nhỏ hơn.',
            '**Quản lý tập đoạn rời nhau:** lưu `map<int,int>` từ đầu mút trái tới đầu mút phải. Khi thêm `[l, r]`, tìm các đoạn chạm vào nó bằng `upper_bound(l)` và lùi một bước, gộp rồi xóa chúng.',
            'Mỗi đoạn chỉ được thêm và xóa một lần, nên tổng chi phí là `O(n log n)`.',
          ],
        },
        {
          type: 'callout',
          tone: 'info',
          title: 'Mở rộng THPT',
          text: '`unordered_map` trung bình `O(1)` nhưng có test cố tình làm va chạm băm khiến nó chậm tới `O(n)` mỗi thao tác. Cách chống: tự viết hàm băm (ví dụ splitmix64 cộng một số ngẫu nhiên theo thời gian) truyền vào tham số thứ ba. `ordered_set` của thư viện `pb_ds` có thêm `find_by_order(k)` (phần tử thứ k) và `order_of_key(x)` (số phần tử nhỏ hơn x), cùng `O(log n)`.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo',
          text: 'Dùng hàm thành viên `s.lower_bound(x)`, không dùng `lower_bound(s.begin(), s.end(), x)`: cách sau chạy `O(n)` trên set. Chỉ đọc `map` bằng `cnt.count(x)` hoặc `cnt.find(x)` nếu không muốn tạo khóa mới.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: '`ms.erase(x)` xóa sạch mọi bản sao, rất dễ sai khi chỉ muốn xóa một. Không giải tham chiếu `s.end()` và không gọi `prev(s.begin())`. Truy cập `cnt[x]` khi chỉ muốn kiểm tra sẽ vô tình chèn khóa `x`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Multiset: thêm, xóa một bản sao, tìm số gần nhất',
      source: `// Input: q, rồi q dòng "t x": t=1 thêm x, t=2 xóa một bản sao x (nếu có),
// t=3 in số trong tập gần x nhất (bằng nhau thì in số nhỏ hơn; tập rỗng in -1)
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int q;
    cin >> q;
    multiset<long long> ms;
    while (q--) {
        int t;
        long long x;
        cin >> t >> x;
        if (t == 1) {
            ms.insert(x);
        } else if (t == 2) {
            auto it = ms.find(x);
            if (it != ms.end()) ms.erase(it);   // chỉ xóa một bản sao
        } else {
            if (ms.empty()) { cout << -1 << "\\n"; continue; }
            auto it = ms.lower_bound(x);        // số nhỏ nhất >= x
            long long best = 0;
            bool has = false;
            if (it != ms.begin()) {             // số lớn nhất < x
                best = *prev(it);
                has = true;
            }
            if (it != ms.end() && (!has || *it - x < x - best)) best = *it;
            cout << best << "\\n";
        }
    }
    return 0;
}
`,
      explain:
        'Mỗi truy vấn `O(log n)`, tổng `O(q log q)`. Điểm mấu chốt là `erase(find(x))` để xóa đúng một bản sao và kiểm tra `begin()`, `end()` trước khi dùng iterator.',
    },
  ],
};

export default content;
