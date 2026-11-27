import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'stl-vector-algorithms',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: 'Mảng thường giống một hộp bút cố định số ngăn. **vector** giống một chiếc túi co giãn: cần thêm bút thì `push_back`, túi tự nới rộng. vector biết luôn số phần tử của mình qua `v.size()`.',
        },
        {
          type: 'p',
          text: 'Thư viện chuẩn C++ (STL) còn có sẵn nhiều "dụng cụ": sắp xếp, đảo ngược, tìm lớn nhất, tính tổng... Thay vì tự viết vòng lặp dễ sai, em gọi hàm có sẵn chỉ bằng một dòng.',
        },
        {
          type: 'p',
          text: 'Các hàm này làm việc trên một **đoạn** cho bởi hai **iterator** (con trỏ vị trí): `v.begin()` chỉ phần tử đầu, `v.end()` chỉ vị trí **ngay sau** phần tử cuối. Với mảng thường `a[0..n-1]` thì dùng `a` và `a + n`.',
        },
      ],
    },
    {
      heading: 'Cú pháp và ví dụ',
      blocks: [
        {
          type: 'table',
          headers: ['Cú pháp', 'Ý nghĩa', 'Ví dụ với v = {5, 2, 8, 2}'],
          rows: [
            ['`vector<int> v(n, 0);`', 'Tạo n phần tử bằng 0', '`v.resize(m)` đổi kích thước thành m'],
            ['`v.push_back(x)`, `v.pop_back()`', 'Thêm vào cuối / bỏ phần tử cuối', 'push_back(1): {5, 2, 8, 2, 1}'],
            ['`vector<vector<int>> g(n, vector<int>(m, 0));`', 'Bảng 2 chiều n hàng m cột', '`g[i][j]`'],
            ['`for (int x : v)`', 'Range-for: duyệt từng phần tử', 'In ra 5 2 8 2'],
            ['`sort(v.begin(), v.end())`', 'Sắp tăng dần', '{2, 2, 5, 8}'],
            ['`sort(v.begin(), v.end(), greater<int>())`', 'Sắp giảm dần', '{8, 5, 2, 2}'],
            ['`reverse(v.begin(), v.end())`', 'Đảo ngược', '{2, 8, 2, 5}'],
            ['`*max_element(v.begin(), v.end())`', 'Giá trị lớn nhất (`min_element` tương tự)', '8'],
            ['`accumulate(v.begin(), v.end(), 0LL)`', 'Tính tổng, `0LL` để tổng là long long', '17'],
            ['`v.erase(unique(v.begin(), v.end()), v.end())`', 'Xóa phần tử trùng **liền nhau**, nên sort trước', 'Sau sort: {2, 5, 8}'],
            ['`lower_bound(v.begin(), v.end(), x)`', 'Trên dãy đã sắp, vị trí đầu tiên có giá trị `>= x`', 'v = {2, 5, 8}, x = 4: vị trí 1'],
          ],
        },
        {
          type: 'p',
          text: 'Lấy chỉ số từ iterator: `int i = lower_bound(v.begin(), v.end(), x) - v.begin();`. Nếu `i == v.size()` thì không có phần tử nào `>= x`.',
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
          text: '`accumulate(..., 0)` trả về `int` nên tổng lớn sẽ tràn: luôn viết `0LL`. `unique` chỉ xóa phần tử trùng đứng cạnh nhau và **không** tự thu nhỏ vector: phải sort trước rồi `erase`. `lower_bound` chỉ đúng trên dãy **đã sắp**. Gọi `*max_element` trên vector rỗng là lỗi.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo',
          text: 'Biết trước số phần tử thì tạo `vector<int> v(n)` rồi đọc `cin >> v[i]`, nhanh hơn `push_back` từng phần tử. `sort` có độ phức tạp `O(n log n)`, đủ nhanh cho n cỡ 10^6.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Các hàm có sẵn trên vector',
      source: `// Input: dòng 1 là n, dòng 2 là n số nguyên, dòng 3 là số x
// Output: dãy đã sắp, tổng, min/max, các giá trị khác nhau, vị trí lower_bound của x, dãy đảo ngược
#include <bits/stdc++.h>
using namespace std;

void inDay(const vector<int> &v) {
    for (int x : v) cout << x << " ";   // range-for
    cout << "\\n";
}

int main() {
    int n;
    cin >> n;
    vector<int> v(n);
    for (int i = 0; i < n; i++) cin >> v[i];
    int x;
    cin >> x;

    sort(v.begin(), v.end());
    cout << "Da sap: "; inDay(v);

    long long tong = accumulate(v.begin(), v.end(), 0LL);   // 0LL tránh tràn
    cout << "Tong: " << tong << "\\n";
    cout << "Min: " << *min_element(v.begin(), v.end())
         << " Max: " << *max_element(v.begin(), v.end()) << "\\n";

    v.erase(unique(v.begin(), v.end()), v.end());   // dãy đã sắp nên xóa hết trùng
    cout << "Khac nhau (" << v.size() << "): "; inDay(v);

    int i = lower_bound(v.begin(), v.end(), x) - v.begin();   // vị trí đầu tiên >= x
    if (i == (int)v.size()) cout << "Khong co so nao >= " << x << "\\n";
    else cout << "So dau tien >= " << x << " la " << v[i] << " o vi tri " << i << "\\n";

    reverse(v.begin(), v.end());
    cout << "Dao nguoc: "; inDay(v);
    return 0;
}
`,
      explain:
        'Phần tốn thời gian nhất là `sort`, `O(n log n)`; `accumulate`, `unique`, `reverse` là `O(n)`, `lower_bound` là `O(log n)`. Nhớ sort trước khi `unique` và `lower_bound`.',
    },
  ],
};

export default content;
