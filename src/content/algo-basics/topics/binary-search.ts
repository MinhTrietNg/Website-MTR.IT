import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'binary-search',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán: cho mảng $a$ đã sắp xếp tăng dần, tìm vị trí đầu tiên có giá trị lớn hơn hoặc bằng $x$. Duyệt từ đầu mảng mất $O(n)$.',
        },
        {
          type: 'p',
          text: 'Tìm kiếm nhị phân mỗi bước xem phần tử ở giữa rồi bỏ đi một nửa. Số lần chia đôi $n$ cho tới khi còn 1 được ký hiệu là $\\log n$ (logarit cơ số 2), nên cách này chỉ mất $O(\\log n)$. Mảng $10^6$ phần tử chỉ cần khoảng 20 bước.',
        },
        {
          type: 'p',
          text: 'Cách làm này cần mảng có tính **đơn điệu**: mọi phần tử bên trái có $a[i] < x$, mọi phần tử bên phải có $a[i] \\ge x$. Ta đi tìm ranh giới giữa hai phần đó. Trò đoán số từ 1 đến 100 cũng vậy: hỏi "Có lớn hơn 50 không?" rồi loại hẳn một nửa số.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Dùng khoảng nửa mở $[\\mathit{lo}, \\mathit{hi})$, ban đầu `lo = 0` và `hi = n`. Ta giữ một **bất biến**, tức điều luôn đúng sau mỗi vòng lặp: mọi chỉ số $i < \\mathit{lo}$ có $a[i] < x$, mọi chỉ số $i \\ge \\mathit{hi}$ có $a[i] \\ge x$. Vì vậy đáp án luôn nằm trong đoạn $[\\mathit{lo}, \\mathit{hi}]$.',
            'Khi $\\mathit{lo} < \\mathit{hi}$, lấy `mid = lo + (hi - lo) / 2`.',
            'Nếu $a[\\mathit{mid}] \\ge x$ thì gán `hi = mid`, vì đáp án là $\\mathit{mid}$ hoặc nằm bên trái. Ngược lại gán `lo = mid + 1`.',
            'Khi $\\mathit{lo} = \\mathit{hi}$, đó là vị trí đầu tiên có $a[i] \\ge x$, hoặc bằng $n$ nếu không có vị trí nào. Hàm `lower_bound` của C++ làm đúng việc này. Hàm `upper_bound` làm giống hệt nhưng đổi điều kiện thành $a[\\mathit{mid}] > x$.',
          ],
        },
        {
          type: 'p',
          text: 'Bảng dưới chạy tay với $a = [1, 3, 3, 5, 8, 9]$, chỉ số tính từ 0, tìm vị trí đầu tiên có giá trị $\\ge 4$.',
        },
        {
          type: 'table',
          headers: ['Bước', '$\\mathit{lo}$', '$\\mathit{hi}$', '$\\mathit{mid}$', '$a[\\mathit{mid}]$', 'So với $x = 4$'],
          rows: [
            ['1', '0', '6', '3', '5', '$5 \\ge 4$ nên `hi = 3`'],
            ['2', '0', '3', '1', '3', '$3 < 4$ nên `lo = 2`'],
            ['3', '2', '3', '2', '3', '$3 < 4$ nên `lo = 3`'],
            ['Dừng', '3', '3', '—', '—', 'Đáp án là chỉ số 3, giá trị 5'],
          ],
        },
        {
          type: 'p',
          text: 'Muốn đếm số phần tử có giá trị trong đoạn $[L, R]$, lấy `upper_bound(R) - lower_bound(L)`.',
        },
      ],
    },
    {
      heading: 'Đọc mô phỏng',
      blocks: [
        {
          type: 'p',
          text: 'Có hai cách tự viết `lower_bound` hay gặp, cả hai đều đúng nếu giữ đúng bất biến. Phần lý thuyết và code mẫu dùng cách 1. Tab Mô phỏng dùng cách 2 để em thấy được cả hai cách.',
        },
        {
          type: 'table',
          headers: ['', 'Cách 1: $[\\mathit{lo}, \\mathit{hi})$', 'Cách 2: $[\\mathit{lo}, \\mathit{hi}]$ và `ans`'],
          rows: [
            ['Khởi tạo', '`lo = 0, hi = n`', '`lo = 0, hi = n - 1, ans = n`'],
            ['Điều kiện lặp', '`while (lo < hi)`', '`while (lo <= hi)`'],
            ['`a[mid] >= x`', '`hi = mid`, giữ `mid` trong khoảng', '`ans = mid; hi = mid - 1`, đã lưu `mid` vào `ans`'],
            ['`a[mid] < x`', '`lo = mid + 1`', '`lo = mid + 1`'],
            ['Đáp án', '`lo`, lúc `lo == hi`', '`ans`'],
          ],
        },
        {
          type: 'p',
          text: 'Mô phỏng dùng mảng 12 phần tử `a = [1, 3, 3, 4, 7, 7, 7, 9, 12, 15, 15, 20]` và đếm số lần xuất hiện của `x = 7` bằng hai lần tìm. Lần thứ nhất, `lowerBound(7)` cho ô đầu tiên có giá trị lớn hơn hoặc bằng 7, là ô 4. Lần thứ hai, `lowerBound(8)` cho ô đầu tiên có giá trị lớn hơn 7, là ô 7. Hiệu $7 - 4 = 3$ là số lần xuất hiện.',
        },
        {
          type: 'p',
          text: 'Khi tự viết, chọn một cách và dùng nhất quán. Đừng trộn `hi = n` của cách 1 với `while (lo <= hi)` của cách 2, vì chương trình sẽ đọc `a[n]` nằm ngoài mảng.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Dùng thư viện khi có thể',
          text: 'Biểu thức `lower_bound(a.begin(), a.end(), x) - a.begin()` cho chỉ số đầu tiên có giá trị $\\ge x$. Hàm `upper_bound` cho chỉ số đầu tiên có giá trị $> x$. Chỉ tự viết khi điều kiện không phải phép so sánh đơn giản với một giá trị.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy vòng lặp vô hạn',
          text: 'Nếu viết `lo = mid` thay cho `lo = mid + 1` trong khi tính `mid = (lo + hi) / 2`, thì lúc $\\mathit{hi} = \\mathit{lo} + 1$ khoảng không bao giờ thu hẹp và vòng lặp chạy mãi. Mỗi nhánh phải làm khoảng nhỏ đi. Nhớ **sắp xếp mảng trước** khi tìm.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đếm số phần tử nằm trong khoảng giá trị [L, R]',
      source: `// Input: n q, dòng sau n số nguyên, tiếp theo q dòng "L R"
// Output: mỗi câu hỏi in số phần tử có giá trị trong [L, R]
#include <bits/stdc++.h>
using namespace std;

int n;
vector<long long> a;

// chỉ số đầu tiên có a[i] >= x (giống std::lower_bound), n nếu không có
int firstGE(long long x) {
    int lo = 0, hi = n; // đáp án nằm trong [lo, hi]
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] >= x) hi = mid; // mid có thể là đáp án
        else lo = mid + 1;         // mid chắc chắn không phải
    }
    return lo;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int q;
    cin >> n >> q;
    a.resize(n);
    for (auto &x : a) cin >> x;
    sort(a.begin(), a.end()); // bắt buộc sắp xếp trước
    while (q--) {
        long long L, R;
        cin >> L >> R;
        // firstGE(R + 1) chính là upper_bound(R) với số nguyên
        int cnt = firstGE(R + 1) - firstGE(L);
        cout << max(cnt, 0) << "\\n";
    }
    return 0;
}
`,
      explain: 'Sắp xếp tốn $O(n \\log n)$, mỗi câu hỏi tốn $O(\\log n)$. Khi $L > R$, hiệu có thể âm nên chương trình in `max(cnt, 0)`.',
    },
  ],
};

export default content;
