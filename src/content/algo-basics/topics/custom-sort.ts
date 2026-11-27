import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'custom-sort',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Khi đi thi, ta gần như luôn dùng hàm `sort(a.begin(), a.end())` có sẵn, chạy trong $O(n \\log n)$. Ở đây $\\log n$ tính theo cơ số 2; vì $2^{20} \\approx 10^6$, sắp xếp $10^6$ số chỉ tốn cỡ $2 \\cdot 10^7$ phép so sánh. Khi cần thứ tự khác tăng dần, ta đưa thêm một **hàm so sánh** `cmp(x, y)`. Hàm này trả về `true` khi phần tử thứ nhất phải đứng trước phần tử thứ hai.',
        },
        {
          type: 'p',
          text: 'Ví dụ, xếp hạng học sinh theo điểm giảm dần, cùng điểm thì theo tên tăng dần. Danh sách `Dung 9, An 8, Binh 9, Chi 8` sau khi sắp là `Binh 9, Dung 9, An 8, Chi 8`.',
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
            ['`stable_sort(...)`', 'Giống `sort`, nhưng các phần tử bằng nhau giữ thứ tự ban đầu.'],
            ['`iota(id.begin(), id.end(), 0)` rồi sắp `id`', 'Sắp mảng chỉ số: mảng gốc giữ nguyên, và biết mỗi phần tử lúc đầu đứng thứ mấy.'],
          ],
        },
        {
          type: 'steps',
          items: [
            'Liệt kê các khóa theo thứ tự ưu tiên, kèm chiều tăng hay giảm của từng khóa.',
            'Viết lambda: so khóa 1, nếu khác nhau thì trả kết quả ngay; nếu bằng nhau thì so tiếp khóa 2, và cứ thế.',
            'Kiểm tra quy tắc **strict weak ordering**. `cmp(x, x)` phải là `false`. Nếu `cmp(x, y)` đúng thì `cmp(y, x)` sai. Nếu `cmp(x, y)` và `cmp(y, z)` cùng đúng thì `cmp(x, z)` đúng.',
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
          text: 'Cần in ra vị trí ban đầu thì sắp mảng chỉ số, hoặc lưu `pair(giá trị, chỉ số)`. Muốn các phần tử bằng nhau giữ thứ tự nhập thì dùng `stable_sort`, vì `sort` không bảo đảm điều này.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Không dùng `<=` hoặc `>=` trong hàm so sánh. Khi hai phần tử bằng nhau, hàm sẽ trả `true` và vi phạm strict weak ordering. Khi đó chương trình có thể cho kết quả sai hoặc bị lỗi khi chạy (RE). Truyền tham số bằng `const T&` để không phải sao chép struct lớn.',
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
        'Cả `sort` và `stable_sort` đều chạy trong $O(n \\log n)$. Hàm so sánh chỉ dùng `<` hoặc `>`, nên luôn đúng quy tắc strict weak ordering.',
    },
  ],
};

export default content;
