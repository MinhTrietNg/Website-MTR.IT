import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'heap',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Trong **hàng đợi ưu tiên**, phần tử được lấy ra trước là phần tử ưu tiên nhất (lớn nhất hoặc nhỏ nhất), không phải phần tử vào trước. Phòng cấp cứu cũng vậy: ca nặng nhất được vào trước.',
        },
        {
          type: 'p',
          text: 'Bên trong, hàng đợi ưu tiên là một **heap**: cây nhị phân gần đầy, trong đó nút cha luôn lớn hơn hoặc bằng hai nút con (max-heap). Cây được cất trong mảng $a$ đánh số từ 1. Nút $i$ có hai con $2i$, $2i + 1$ và cha $\\lfloor i/2 \\rfloor$, tức phần nguyên của $i/2$ (trong C++ là `i / 2`). Gốc $a[1]$ luôn là số lớn nhất.',
        },
        {
          type: 'p',
          text: 'Thêm một phần tử hay xóa gốc đều tốn $O(\\log n)$, vì chỉ đi trên một đường từ gốc tới lá. Mỗi tầng của heap chứa gấp đôi tầng trên, nên $n$ phần tử chỉ xếp thành khoảng $\\log n$ tầng (logarit cơ số 2), chừng 20 tầng khi $n = 10^6$. Xem phần tử lớn nhất tốn $O(1)$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'list',
          items: [
            '**Thêm (sift-up)**: đặt số mới vào cuối mảng. Trong khi số đó lớn hơn cha thì đổi chỗ với cha.',
            '**Xóa gốc (sift-down)**: chép phần tử cuối lên gốc rồi giảm kích thước. Trong khi số đó nhỏ hơn con lớn hơn trong hai con thì đổi chỗ với con đó.',
          ],
        },
        {
          type: 'p',
          text: 'Trong C++ có sẵn `priority_queue<int>` là max-heap. Min-heap viết là `priority_queue<int, vector<int>, greater<int>>`. Với `pair`, heap so sánh `first` trước rồi tới `second`.',
        },
        {
          type: 'table',
          headers: ['Bước', 'Mảng heap', 'Giải thích'],
          rows: [
            ['Ban đầu', '9 5 7 1 3', 'Max-heap 5 phần tử'],
            ['Thêm 8', '9 5 7 1 3 8', '8 ở vị trí 6, cha là vị trí 3 (giá trị 7)'],
            ['$8 > 7$, đổi chỗ', '9 5 8 1 3 7', 'Cha mới là vị trí 1 (giá trị 9)'],
            ['$8 < 9$, dừng', '9 5 8 1 3 7', 'Heap hợp lệ'],
          ],
        },
        {
          type: 'table',
          headers: ['Bài toán', 'Cách dùng heap'],
          rows: [
            ['Gộp dãy chi phí nhỏ nhất', 'Min-heap: mỗi lần lấy hai số nhỏ nhất $x$, $y$, cộng $x + y$ vào chi phí rồi đẩy $x + y$ trở lại'],
            ['$k$ phần tử lớn nhất', 'Min-heap giữ đúng $k$ số; số mới lớn hơn gốc thì bỏ gốc và đẩy số mới vào. Độ phức tạp $O(n \\log k)$'],
            ['Trung vị động', 'Max-heap giữ nửa nhỏ, min-heap giữ nửa lớn, cân bằng để kích thước lệch nhau không quá 1; trung vị nằm ở gốc max-heap'],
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
          title: 'Mẹo',
          text: 'Muốn min-heap mà không viết `greater`, có thể đẩy `-x` vào max-heap và đổi dấu khi lấy ra. Với `pair<khoảng cách, đỉnh>`, heap tự sắp theo khoảng cách.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: '`priority_queue` mặc định là max-heap, không phải min-heap. Gọi `top()` hoặc `pop()` khi heap rỗng gây lỗi chạy. Tổng chi phí gộp dễ vượt `int`, nên dùng `long long`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Gộp dãy với chi phí nhỏ nhất',
      source: `// Input: n, rồi n số nguyên dương a[i] (n <= 2e5, a[i] <= 1e9)
// Gộp hai số x, y tốn x + y; gộp tới khi còn 1 số. Output: tổng chi phí nhỏ nhất
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    // min-heap: phần tử nhỏ nhất nằm ở top()
    priority_queue<long long, vector<long long>, greater<long long>> pq;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        pq.push(x);
    }
    long long cost = 0;
    while (pq.size() > 1) {
        long long x = pq.top(); pq.pop();   // nhỏ nhất
        long long y = pq.top(); pq.pop();   // nhỏ nhì
        cost += x + y;
        pq.push(x + y);                     // đống mới quay lại heap
    }
    cout << cost << "\\n";
    return 0;
}
`,
      explain:
        'Có $n - 1$ lần gộp, mỗi lần $O(\\log n)$, tổng $O(n \\log n)$. Luôn gộp hai số nhỏ nhất là chiến lược tham lam đúng, giống cách dựng mã Huffman.',
    },
  ],
};

export default content;
