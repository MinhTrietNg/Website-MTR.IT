import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'struct-pair',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: 'Mỗi học sinh có tên và điểm. Cất tên vào một mảng và điểm vào một mảng khác thì hai mảng dễ bị lệch nhau. Kiểu **struct** gom mọi thông tin của một người vào một biến. Khi đó mỗi phần tử của mảng chứa đủ tên và điểm của một học sinh, nên không thể lệch nhau.',
        },
        {
          type: 'p',
          text: 'Thư viện chuẩn có sẵn hai kiểu gom dữ liệu dùng ngay, không cần tự định nghĩa:',
        },
        {
          type: 'list',
          items: [
            '**pair**: gom đúng hai giá trị, tên là `first` và `second`.',
            '**tuple**: gom nhiều giá trị hơn. Lấy giá trị thứ `k`, đếm từ 0, bằng `get<k>(t)`.',
          ],
        },
        {
          type: 'p',
          text: 'Hai `pair` được so sánh **theo thứ tự từ điển**: so `first` trước, nếu bằng nhau mới so `second`. Ví dụ $(2, 7) < (3, 1)$ vì $2 < 3$. Còn $(2, 5) < (2, 7)$ vì hai số đầu bằng nhau và $5 < 7$.',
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
            ['`auto [ten, tuoi, dtb] = t;`', 'Tách tuple, pair hay struct ra từng biến (C++17)', '`ten` bằng `"An"`'],
          ],
        },
        {
          type: 'steps',
          items: [
            'Muốn so sánh hai struct, em phải tự định nghĩa **toán tử `<`** trong struct: `bool operator<(const HocSinh &o) const`.',
            'Toán tử trả về `true` khi học sinh hiện tại phải đứng trước học sinh `o`.',
            'Ví dụ, điểm cao hơn đứng trước. Cùng điểm thì tên nhỏ hơn theo thứ tự từ điển đứng trước.',
            'Ở bài sau, hàm `sort` dùng toán tử này để sắp xếp cả mảng struct.',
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
          text: 'Quên dấu `;` sau dấu `}` của struct sẽ gây lỗi biên dịch khó hiểu. Toán tử `<` phải nhận `const HocSinh &o` và có chữ `const` ở cuối; thiếu một trong hai thì nhiều hàm có sẵn báo lỗi. Đừng dùng `<=` trong `operator<`, vì với hai phần tử bằng nhau toán tử này phải trả về `false`.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo',
          text: 'Muốn sắp giảm theo điểm rồi tăng theo tên mà không viết struct, em lưu `pair<int, string>` với `first = -diem`. Phép so sánh từ điển của pair sẽ cho đúng thứ tự đó. Dữ liệu từ ba trường trở lên thì nên dùng struct cho dễ đọc.',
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
        'Chương trình duyệt mảng một lần để tìm học sinh đứng đầu, tốn $O(n)$ phép so sánh. Toán tử `<` chỉ viết một lần, sau này `sort` và `min_element` đều dùng lại được.',
    },
  ],
};

export default content;
