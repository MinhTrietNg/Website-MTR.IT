import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'coordinate-compression',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Nhiều bài có giá trị rất lớn (tới `10^9`) nhưng chỉ có `n <= 2 * 10^5` số. Ta không thể tạo mảng đếm dài `10^9`. Tuy nhiên, nhiều bài chỉ quan tâm **thứ tự lớn nhỏ** giữa các số, không quan tâm giá trị thật.',
        },
        {
          type: 'p',
          text: 'Rời rạc hóa: thay mỗi số bằng **thứ hạng** của nó trong các giá trị khác nhau, tức là một số trong `0..k-1` (`k` là số giá trị khác nhau). Thứ tự và việc bằng nhau được giữ nguyên.',
        },
        {
          type: 'p',
          text: 'Ví dụ: `a = [100, 5, 1000000000, 5, 42]`. Các giá trị khác nhau đã sắp là `[5, 42, 100, 1000000000]`, nên `a` trở thành `[2, 0, 3, 0, 1]`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Chép mảng `a` sang mảng `vals`.',
            'Sắp xếp `vals`: `sort(vals.begin(), vals.end())`.',
            'Xoá phần tử trùng: `vals.erase(unique(vals.begin(), vals.end()), vals.end())`. Lúc này `vals` có `k` giá trị khác nhau, tăng dần.',
            'Với mỗi `a[i]`: `a[i] = lower_bound(vals.begin(), vals.end(), a[i]) - vals.begin()`, là chỉ số của `a[i]` trong `vals`.',
            'Cần giá trị gốc thì tra ngược: giá trị thật của hạng `c` là `vals[c]`.',
          ],
        },
        {
          type: 'table',
          headers: ['Giá trị gốc', '100', '5', '1000000000', '5', '42'],
          rows: [
            ['Vị trí trong vals = [5, 42, 100, 1000000000]', '2', '0', '3', '0', '1'],
          ],
        },
        {
          type: 'p',
          text: 'Sau khi nén, có thể dùng mảng đếm kích thước `k`, làm chỉ số cho cây Fenwick, hoặc đánh dấu các mốc tọa độ khi quét đoạn.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Gom đủ giá trị trước khi nén',
          text: 'Nếu truy vấn cũng chứa giá trị (ví dụ đầu mút đoạn `l`, `r`), hãy **đưa tất cả vào `vals` trước khi sắp xếp**, để mọi giá trị đều có hạng. Muốn hạng bắt đầu từ 1 (cho Fenwick) thì cộng thêm 1.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: '`unique` chỉ dồn phần tử trùng **liền kề** và không tự xoá, nên phải sắp xếp trước và gọi `erase`. Nén làm mất khoảng cách thật giữa các giá trị: bài cần độ dài (như tổng chiều dài các đoạn) phải dùng `vals[c+1] - vals[c]`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Rời rạc hóa mảng giá trị lớn',
      source: `// Input: n, dòng sau n số nguyên (|a[i]| <= 10^18)
// Output: dòng 1 là k (số giá trị khác nhau), dòng 2 là mảng sau khi nén
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;

    vector<long long> vals = a;
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end()); // bỏ trùng

    vector<int> c(n);
    for (int i = 0; i < n; i++) {
        // thứ hạng của a[i] trong các giá trị khác nhau, từ 0 đến k-1
        c[i] = lower_bound(vals.begin(), vals.end(), a[i]) - vals.begin();
    }

    cout << vals.size() << "\\n";
    for (int i = 0; i < n; i++) cout << c[i] << (i + 1 == n ? '\\n' : ' ');
    return 0;
}
`,
      explain: 'Sắp xếp `O(n log n)` và `n` lần `lower_bound` mỗi lần `O(log n)`, tổng `O(n log n)`, bộ nhớ `O(n)`. Giá trị gốc của hạng `c[i]` luôn lấy lại được bằng `vals[c[i]]`.',
    },
  ],
};

export default content;
