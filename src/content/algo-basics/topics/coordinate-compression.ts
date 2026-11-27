import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'coordinate-compression',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Nhiều bài có giá trị lớn tới $10^9$ nhưng chỉ có $n \\le 2 \\cdot 10^5$ số. Ta không thể tạo mảng đếm dài $10^9$ ô. Tuy nhiên, nhiều bài chỉ quan tâm thứ tự lớn nhỏ giữa các số, không quan tâm giá trị thật.',
        },
        {
          type: 'p',
          text: '**Rời rạc hóa** là thay mỗi số bằng thứ hạng của nó trong các giá trị khác nhau. Nếu có $k$ giá trị khác nhau thì thứ hạng là một số từ 0 đến $k - 1$. Số nhỏ hơn vẫn có hạng nhỏ hơn, hai số bằng nhau vẫn có cùng hạng.',
        },
        {
          type: 'p',
          text: 'Ví dụ: $a = [100, 5, 10^9, 5, 42]$. Các giá trị khác nhau, xếp tăng dần, là $5, 42, 100, 10^9$. Vì vậy mảng $a$ trở thành $[2, 0, 3, 0, 1]$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Chép mảng $a$ sang mảng $\\mathit{vals}$.',
            'Sắp xếp mảng $\\mathit{vals}$ bằng `sort(vals.begin(), vals.end())`.',
            'Xóa các phần tử trùng bằng câu lệnh `vals.erase(unique(vals.begin(), vals.end()), vals.end())`. Lúc này mảng $\\mathit{vals}$ có $k$ giá trị khác nhau, xếp tăng dần.',
            'Thay mỗi $a[i]$ bằng chỉ số của nó trong $\\mathit{vals}$, tính bằng câu lệnh `a[i] = lower_bound(vals.begin(), vals.end(), a[i]) - vals.begin()`.',
            'Cần giá trị gốc thì tra ngược: hạng $c$ có giá trị gốc là $\\mathit{vals}[c]$.',
          ],
        },
        {
          type: 'p',
          text: 'Bảng dưới làm các bước trên cho ví dụ ở phần Ý tưởng, với $\\mathit{vals} = [5, 42, 100, 10^9]$.',
        },
        {
          type: 'table',
          headers: ['Giá trị gốc', 'Vị trí trong $\\mathit{vals}$'],
          rows: [
            ['100', '2'],
            ['5', '0'],
            ['$10^9$', '3'],
            ['5', '0'],
            ['42', '1'],
          ],
        },
        {
          type: 'p',
          text: 'Nén tọa độ là bước chuẩn bị cho nhiều kỹ thuật khác. Sau khi nén, ta dùng được mảng đếm $k$ ô, lấy hạng làm chỉ số cho cây Fenwick, hoặc đánh dấu các mốc tọa độ khi quét đoạn.',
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
          text: 'Nếu truy vấn cũng chứa giá trị, ví dụ đầu mút $l$, $r$ của một đoạn, hãy đưa tất cả vào $\\mathit{vals}$ trước khi sắp xếp. Như vậy mọi giá trị đều có hạng. Cây Fenwick cần hạng bắt đầu từ 1 thì cộng thêm 1 vào hạng.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Hàm `unique` chỉ dồn các phần tử trùng nằm **liền kề** và không tự xóa chúng, nên phải sắp xếp trước và gọi `erase` sau. Nén làm mất khoảng cách thật giữa các giá trị. Bài cần độ dài, như tổng chiều dài các đoạn, phải dùng hiệu $\\mathit{vals}[c + 1] - \\mathit{vals}[c]$.',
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
      explain: 'Sắp xếp tốn $O(n \\log n)$. Chương trình gọi $n$ lần `lower_bound`, mỗi lần $O(\\log n)$, nên tổng cộng là $O(n \\log n)$ thời gian và $O(n)$ bộ nhớ. Giá trị gốc của hạng `c[i]` luôn lấy lại được bằng `vals[c[i]]`.',
    },
  ],
};

export default content;
