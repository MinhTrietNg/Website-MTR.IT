import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'stl-vector-algorithms',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: 'Kiểu **vector** là mảng tự thay đổi được kích thước. Cần thêm phần tử thì gọi `push_back`, vector tự nới rộng. Một vector luôn biết số phần tử của mình qua `v.size()`.',
        },
        {
          type: 'p',
          text: 'Thư viện chuẩn C++ (STL) còn có sẵn nhiều hàm xử lý dãy như sắp xếp, đảo ngược, tìm số lớn nhất, tính tổng. Em gọi các hàm này bằng một dòng, không phải tự viết vòng lặp dễ sai.',
        },
        {
          type: 'p',
          text: 'Các hàm này làm việc trên một đoạn cho bởi hai **iterator**, tức con trỏ chỉ vị trí. Iterator `v.begin()` chỉ tới phần tử đầu, còn `v.end()` chỉ tới vị trí ngay sau phần tử cuối. Với mảng thường `a` có `n` phần tử, đánh số từ 0, thì dùng `a` và `a + n`.',
        },
      ],
    },
    {
      heading: 'Cú pháp và ví dụ',
      blocks: [
        {
          type: 'table',
          headers: ['Cú pháp', 'Ý nghĩa', 'Ví dụ với `v = {5, 2, 8, 2}`'],
          rows: [
            ['`vector<int> v(n, 0);`', 'Tạo `n` phần tử bằng 0', '`v.resize(m)` đổi kích thước thành `m`'],
            ['`v.push_back(x)`, `v.pop_back()`', 'Thêm vào cuối, bỏ phần tử cuối', 'Sau `push_back(1)`: {5, 2, 8, 2, 1}'],
            ['`vector<vector<int>> g(n, vector<int>(m, 0));`', 'Bảng hai chiều `n` hàng, `m` cột', '`g[i][j]`'],
            ['`for (int x : v)`', 'Range-for: duyệt từng phần tử', 'In ra 5 2 8 2'],
            ['`sort(v.begin(), v.end())`', 'Sắp tăng dần', '{2, 2, 5, 8}'],
            ['`sort(v.begin(), v.end(), greater<int>())`', 'Sắp giảm dần', '{8, 5, 2, 2}'],
            ['`reverse(v.begin(), v.end())`', 'Đảo ngược', '{2, 8, 2, 5}'],
            ['`*max_element(v.begin(), v.end())`', 'Giá trị lớn nhất (`min_element` tương tự)', '8'],
            ['`accumulate(v.begin(), v.end(), 0LL)`', 'Tính tổng; `0LL` để tổng có kiểu `long long`', '17'],
            ['`v.erase(unique(v.begin(), v.end()), v.end())`', 'Xóa phần tử trùng đứng liền nhau, nên sắp xếp trước', 'Sau khi sắp xếp: {2, 5, 8}'],
            ['`lower_bound(v.begin(), v.end(), x)`', 'Trên dãy đã sắp xếp, vị trí đầu tiên có giá trị `>= x`', '`v = {2, 5, 8}`, `x = 4`: vị trí 1'],
          ],
        },
        {
          type: 'p',
          text: 'Muốn có chỉ số thay cho iterator thì lấy kết quả trừ đi `v.begin()`: `int i = lower_bound(v.begin(), v.end(), x) - v.begin();`. Nếu `i == v.size()` thì không có phần tử nào `>= x`.',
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
          text: '`accumulate(..., 0)` trả về `int` nên tổng lớn sẽ tràn; luôn viết `0LL`. Hàm `unique` chỉ xóa phần tử trùng đứng cạnh nhau và không tự thu nhỏ vector, nên phải sắp xếp trước rồi gọi `erase`. Kết quả của `lower_bound` chỉ đúng trên dãy đã sắp xếp. Gọi `*max_element` trên vector rỗng là lỗi.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo',
          text: 'Biết trước số phần tử thì tạo `vector<int> v(n);` rồi đọc `cin >> v[i];`, nhanh hơn `push_back` từng phần tử. Thời gian chạy của `sort` là $O(n \\log n)$, với $\\log n$ là số lần nhân đôi từ 1 để đạt tới $n$. Với $n = 10^6$ thì $\\log n$ chỉ khoảng 20, nên `sort` tốn khoảng $2 \\cdot 10^7$ phép tính, chạy kịp trong 1 giây.',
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
        'Phần tốn thời gian nhất là `sort`, chạy trong $O(n \\log n)$. Các hàm `accumulate`, `unique`, `reverse` chạy trong $O(n)$, còn `lower_bound` chạy trong $O(\\log n)$. Nhớ sắp xếp trước khi gọi `unique` và `lower_bound`.',
    },
  ],
};

export default content;
