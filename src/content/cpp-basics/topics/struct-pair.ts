import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'struct-pair',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: 'Mỗi học sinh có **tên** và **điểm**. Nếu cất tên vào một mảng, điểm vào một mảng khác thì dễ lệch nhau. **struct** giống một tấm thẻ học sinh: gom mọi thông tin của một người vào một chỗ, mang đi đâu cũng đủ.',
        },
        {
          type: 'p',
          text: '**pair** là tấm thẻ có sẵn chỉ gồm 2 ô, gọi là `first` và `second`. **tuple** là tấm thẻ có nhiều ô hơn, lấy ô thứ k bằng `get<k>(t)`.',
        },
        {
          type: 'p',
          text: 'Hai `pair` được so sánh **theo thứ tự từ điển**: so `first` trước, nếu bằng nhau mới so `second`. Ví dụ `(2, 7) < (3, 1)` vì 2 < 3, còn `(2, 5) < (2, 7)` vì first bằng nhau và 5 < 7.',
        },
      ],
    },
    {
      heading: 'Cú pháp và ví dụ',
      blocks: [
        {
          type: 'table',
          headers: ['Cú pháp', 'Ý nghĩa', 'Ví dụ'],
          rows: [
            ['`struct HocSinh { string ten; int diem; };`', 'Định nghĩa kiểu mới (nhớ dấu `;` cuối)', '`HocSinh h = {"An", 8};`'],
            ['`h.ten`, `h.diem`', 'Lấy từng trường bằng dấu chấm', '`cout << h.ten;`'],
            ['`pair<int, int> p = {2, 5};`', 'Cặp hai giá trị', '`p.first` là 2, `p.second` là 5'],
            ['`make_pair(a, b)`', 'Tạo pair nhanh', '`make_pair(1, \'x\')`'],
            ['`tuple<string, int, double> t = {"An", 15, 8.5};`', 'Bộ nhiều giá trị', '`get<1>(t)` là 15'],
            ['`auto [ten, tuoi, dtb] = t;`', 'Tách tuple/pair/struct ra từng biến (C++17)', '`ten` là "An"'],
          ],
        },
        {
          type: 'steps',
          items: [
            'Muốn so sánh hai struct, em phải tự định nghĩa **toán tử `<`** trong struct: `bool operator<(const HocSinh &o) const`.',
            'Hàm trả về `true` khi tấm thẻ hiện tại **đứng trước** tấm thẻ `o`.',
            'Ví dụ: điểm cao đứng trước; cùng điểm thì tên nhỏ hơn theo từ điển đứng trước.',
            'Bài sau, hàm `sort` sẽ dùng chính toán tử này để sắp xếp cả mảng struct.',
          ],
        },
      ],
    },
    {
      heading: 'Lỗi hay gặp',
      blocks: [
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy khi thi',
          text: 'Quên dấu `;` sau dấu `}` của struct gây lỗi biên dịch khó hiểu. Toán tử `<` phải nhận `const HocSinh &o` và có chữ `const` ở cuối, thiếu thì nhiều hàm có sẵn báo lỗi. Đừng viết `<=` trong `operator<`: với hai phần tử bằng nhau nó phải trả về `false`.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo',
          text: 'Muốn sắp giảm theo điểm rồi tăng theo tên mà lười viết struct, có thể lưu `pair<int, string>` với `first = -diem`: so sánh từ điển của pair làm luôn việc đó. Dữ liệu từ 3 trường trở lên thì nên dùng struct cho dễ đọc.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Tìm học sinh đứng đầu bằng toán tử < tự định nghĩa',
      source: `// Input: dòng 1 là n, tiếp theo n dòng "ten diem" (tên không có dấu cách)
// Output: học sinh đứng đầu (điểm cao nhất, cùng điểm thì tên nhỏ nhất), rồi ví dụ pair và tuple
#include <bits/stdc++.h>
using namespace std;

struct HocSinh {
    string ten;
    int diem;
    // true nếu học sinh này đứng trước học sinh o
    bool operator<(const HocSinh &o) const {
        if (diem != o.diem) return diem > o.diem;  // điểm cao đứng trước
        return ten < o.ten;                        // cùng điểm: tên nhỏ đứng trước
    }
};

int main() {
    int n;
    cin >> n;
    vector<HocSinh> a(n);
    for (int i = 0; i < n; i++) cin >> a[i].ten >> a[i].diem;

    HocSinh best = a[0];
    for (int i = 1; i < n; i++)
        if (a[i] < best) best = a[i];   // dùng toán tử < vừa định nghĩa
    cout << "Dung dau: " << best.ten << " " << best.diem << "\\n";

    pair<int, int> p1 = {2, 5}, p2 = {2, 7};
    cout << "p1 < p2: " << (p1 < p2) << "\\n";   // so first rồi mới so second

    tuple<string, int, double> t = {"An", 15, 8.5};
    auto [ten, tuoi, dtb] = t;                    // tách ra từng biến
    cout << ten << " " << tuoi << " " << dtb << " " << get<1>(t) << "\\n";
    return 0;
}
`,
      explain:
        'Duyệt một lần để tìm phần tử đứng đầu, `O(n)` phép so sánh. Toán tử `<` viết đúng một lần, sau này `sort`, `min_element` đều dùng lại được.',
    },
  ],
};

export default content;
