import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'meet-in-the-middle',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán điển hình: cho $n \\le 40$ số, đếm số tập con có tổng đúng bằng $X$. Thử hết $2^{40} \\approx 10^{12}$ tập con thì quá chậm. Nếu chia đôi dãy thành hai nửa thì mỗi nửa chỉ có $2^{20} \\approx 10^6$ tập con, liệt kê hết được.',
        },
        {
          type: 'p',
          text: 'Mỗi tập con của cả dãy ghép từ một tập con của nửa trái và một tập con của nửa phải. Vậy với mỗi tổng $s$ của nửa trái, ta chỉ cần đếm số tổng của nửa phải bằng $X - s$.',
        },
        {
          type: 'p',
          text: 'Ví dụ $a = [1, 2, 3, 2]$ và $X = 5$. Nửa trái $[1, 2]$ có các tổng $\\{0, 1, 2, 3\\}$, nửa phải $[3, 2]$ có các tổng $\\{0, 2, 3, 5\\}$. Các cách ghép là $0 + 5$, $2 + 3$ và $3 + 2$, nên có 3 tập con.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Chia dãy thành nửa trái gồm $n/2$ phần tử đầu (làm tròn xuống) và nửa phải gồm phần còn lại.',
            'Liệt kê mọi tổng tập con của mỗi nửa vào hai mảng $L$ và $R$, mỗi mảng tối đa $2^{20}$ phần tử.',
            'Sắp xếp $R$.',
            'Với mỗi $s$ trong $L$, đếm số phần tử của $R$ bằng $X - s$. Dùng tìm kiếm nhị phân (`equal_range`), hoặc hai con trỏ nếu $L$ cũng đã sắp xếp.',
            'Cộng dồn số đếm vào đáp án, biến đáp án dùng kiểu `long long`.',
          ],
        },
        {
          type: 'table',
          headers: ['Cách', 'Thời gian khi $n = 40$', 'Ghi chú'],
          rows: [
            ['Duyệt mọi tập con', '$2^{40} \\approx 10^{12}$', 'Không chạy kịp'],
            ['Chia đôi, sắp xếp, tìm kiếm nhị phân', '$2^{20} \\cdot 20 \\approx 2 \\cdot 10^7$', 'Cách chuẩn, ổn định'],
            ['Chia đôi, dùng hash (`unordered_map`)', 'Khoảng $2^{20}$ phép tính hash', 'Nhanh trên lý thuyết nhưng hằng số lớn, dễ gặp test chống hash'],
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
          title: 'Dấu hiệu nhận biết',
          text: 'Khi $n$ từ 30 đến 45 và lời giải thử hết là $O(2^n)$, gần như chắc chắn đề cần chia đôi tập. Để liệt kê tổng của một nửa, nhân đôi mảng tổng sau mỗi phần tử: mỗi tổng cũ sinh thêm một tổng mới bằng nó cộng phần tử đó. Cách này nhanh hơn duyệt bitmask.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Tổng có thể vượt `int` (40 số cỡ $10^9$), số tập con thỏa mãn có thể tới $2^{40}$, nên cả hai đều phải dùng `long long`. Đừng quên tập rỗng (tổng 0) ở mỗi nửa nếu đề tính cả tập rỗng. Mỗi mảng $2^{20}$ phần tử `long long` tốn 8 MB, vẫn đủ bộ nhớ.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đếm tập con có tổng bằng X (n ≤ 40)',
      source: `// Input: n X, tiếp theo n số nguyên dương a[i]
// Output: số tập con (kể cả rỗng nếu X = 0) có tổng đúng bằng X
#include <bits/stdc++.h>
using namespace std;

// Liệt kê mọi tổng tập con của a[from..to-1]
vector<long long> allSums(const vector<long long> &a, int from, int to) {
    vector<long long> s = {0};
    for (int i = from; i < to; i++) {
        int sz = s.size();
        for (int k = 0; k < sz; k++) s.push_back(s[k] + a[i]); // thêm a[i] vào mọi tập cũ
    }
    return s;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long X;
    cin >> n >> X;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;

    int h = n / 2;
    vector<long long> L = allSums(a, 0, h);
    vector<long long> R = allSums(a, h, n);
    sort(R.begin(), R.end());

    long long ans = 0;
    for (long long s : L) {
        auto range = equal_range(R.begin(), R.end(), X - s);
        ans += range.second - range.first; // số tổng bên phải bằng X - s
    }
    cout << ans << '\\n';
    return 0;
}
`,
      explain: 'Thời gian $O(n \\cdot 2^{n/2})$, bộ nhớ $O(2^{n/2})$. Số tập con thỏa mãn có thể tới $2^{40}$ nên biến đếm `ans` phải là `long long`.',
    },
  ],
};

export default content;
