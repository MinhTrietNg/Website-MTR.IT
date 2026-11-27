import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'custom-sort',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Trong thi, ta gần như luôn dùng `sort(a.begin(), a.end())` có sẵn, chạy `O(n log n)`. Khi muốn thứ tự khác tăng dần, ta đưa thêm một **hàm so sánh** `cmp(x, y)`: trả về `true` nghĩa là "`x` phải đứng **trước** `y`".',
        },
        {
          type: 'p',
          text: 'Ví dụ: xếp hạng học sinh theo điểm giảm dần, cùng điểm thì theo tên tăng dần. Danh sách `Dung 9, An 8, Binh 9, Chi 8` sau khi sắp là `Binh 9, Dung 9, An 8, Chi 8`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'table',
          headers: ['Cách viết', 'Ý nghĩa'],
          rows: [
            ['`sort(a.begin(), a.end())`', 'Tăng dần theo phép `<`; `pair` so phần `first` trước, bằng thì so `second`.'],
            ['`sort(a.begin(), a.end(), greater<int>())`', 'Giảm dần.'],
            ['`sort(..., [](const T& x, const T& y) { return ...; })`', 'Sắp theo lambda tự viết.'],
            ['`if (x.k1 != y.k1) return x.k1 > y.k1; return x.k2 < y.k2;`', 'Nhiều khóa: khóa 1 giảm, bằng nhau thì khóa 2 tăng.'],
            ['`stable_sort(...)`', 'Như `sort` nhưng phần tử bằng nhau giữ thứ tự ban đầu.'],
            ['`iota(id.begin(), id.end(), 0)` rồi sắp `id`', 'Sắp **chỉ số**: giữ nguyên mảng gốc, biết phần tử đứng thứ mấy lúc đầu.'],
          ],
        },
        {
          type: 'steps',
          items: [
            'Liệt kê các khóa theo thứ tự ưu tiên và chiều (tăng hay giảm) của từng khóa.',
            'Viết lambda: so khóa 1, nếu khác nhau thì trả kết quả luôn; nếu bằng thì so khóa 2, và cứ thế.',
            'Kiểm tra quy tắc **strict weak ordering**: `cmp(x, x)` phải là `false`; nếu `cmp(x, y)` đúng thì `cmp(y, x)` sai; nếu `cmp(x, y)` và `cmp(y, z)` đúng thì `cmp(x, z)` đúng.',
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
          text: 'Cần in ra vị trí ban đầu thì sắp mảng chỉ số, hoặc lưu `pair(giá trị, chỉ số)`. Muốn giữ thứ tự nhập cho các phần tử bằng nhau thì dùng `stable_sort`, vì `sort` không hứa điều đó.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Tuyệt đối không dùng `<=` hoặc `>=` trong hàm so sánh: khi `x == y` hàm trả `true`, vi phạm strict weak ordering, có thể làm chương trình chạy sai hoặc bị lỗi khi chạy (RE). Truyền tham số bằng `const T&` để không phải sao chép struct lớn.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Sắp xếp theo nhiều khóa và stable_sort trên chỉ số',
      source: `// Input: n, sau đó n dòng "tên điểm" (tên không chứa dấu cách)
// Output: n dòng xếp theo điểm giảm, cùng điểm thì tên tăng;
//         dòng cuối: chỉ số ban đầu (từ 1) khi chỉ sắp theo điểm bằng stable_sort
#include <bits/stdc++.h>
using namespace std;

struct Student {
    string name;
    int score;
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<Student> s(n);
    for (auto &x : s) cin >> x.name >> x.score;

    // Cách 1: sắp trực tiếp các struct theo 2 khóa
    vector<Student> b = s;
    sort(b.begin(), b.end(), [](const Student &x, const Student &y) {
        if (x.score != y.score) return x.score > y.score; // khóa 1: điểm giảm dần
        return x.name < y.name;                           // khóa 2: tên tăng dần
    });
    for (auto &x : b) cout << x.name << " " << x.score << "\\n";

    // Cách 2: sắp chỉ số, chỉ theo điểm; stable_sort giữ thứ tự nhập khi bằng điểm
    vector<int> id(n);
    iota(id.begin(), id.end(), 0);
    stable_sort(id.begin(), id.end(), [&](int x, int y) {
        return s[x].score > s[y].score;                   // dùng >, không dùng >=
    });
    for (int i = 0; i < n; i++) cout << id[i] + 1 << " \\n"[i == n - 1];
    return 0;
}
`,
      explain:
        'Cả `sort` và `stable_sort` đều `O(n log n)`. Hàm so sánh chỉ dùng `<` hoặc `>` để luôn đúng quy tắc strict weak ordering.',
    },
  ],
};

export default content;
