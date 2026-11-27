import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'meet-in-the-middle',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán điển hình: cho `n <= 40` số, đếm số tập con có tổng đúng bằng `X`. Thử hết `2^40 ≈ 10^12` tập con là quá chậm. Nhưng nếu **chia đôi** dãy thành hai nửa, mỗi nửa chỉ có `2^20 ≈ 10^6` tập con — liệt kê được dễ dàng.',
        },
        {
          type: 'p',
          text: 'Mỗi tập con của cả dãy = (một tập con nửa trái) + (một tập con nửa phải). Vậy với mỗi tổng `s` của nửa trái, ta chỉ cần đếm có bao nhiêu tổng của nửa phải bằng `X - s`. Ví dụ `a = [1, 2, 3, 2]`, `X = 5`: nửa trái `[1, 2]` có các tổng `{0, 1, 2, 3}`, nửa phải `[3, 2]` có các tổng `{0, 2, 3, 5}`. Ghép: 0+5, 2+3, 3+2 → **3** tập con.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Chia dãy thành nửa trái (`n/2` phần tử) và nửa phải (phần còn lại).',
            'Liệt kê mọi tổng tập con của mỗi nửa vào hai mảng `L` và `R` (mỗi mảng tối đa `2^20` phần tử).',
            'Sắp xếp `R`.',
            'Với mỗi `s` trong `L`, đếm số phần tử bằng `X - s` trong `R` bằng chặt nhị phân (`equal_range`) hoặc dùng hai con trỏ khi `L` cũng đã sắp xếp.',
            'Cộng dồn số đếm vào đáp án (dùng `long long`).',
          ],
        },
        {
          type: 'table',
          headers: ['Cách', 'Thời gian với n = 40', 'Ghi chú'],
          rows: [
            ['Duyệt mọi tập con', '`2^40 ≈ 10^12`', 'Không chạy kịp'],
            ['Chia đôi + sắp xếp + chặt nhị phân', '`2^20 · 20 ≈ 2·10^7`', 'Cách chuẩn, ổn định'],
            ['Chia đôi + hash (`unordered_map`)', '`≈ 2^20` thao tác hash', 'Nhanh trên lý thuyết nhưng hằng số lớn, dễ bị test chống hash'],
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
          text: '`n` khoảng 30–45 và lời giải thử hết là `2^n` thì gần như chắc chắn là chia đôi tập. Liệt kê tổng của một nửa bằng cách "nhân đôi" mảng: mỗi phần tử mới tạo thêm bản sao các tổng cũ cộng phần tử đó — nhanh hơn duyệt bitmask.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Tổng có thể vượt `int` (40 số cỡ `10^9`), số tập con thỏa mãn có thể tới `2^40` — cả hai đều phải `long long`. Đừng quên tập rỗng (tổng 0) ở mỗi nửa nếu đề tính cả tập rỗng. Mảng `2^20` phần tử `long long` tốn 8 MB mỗi mảng, vẫn ổn.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đếm tập con có tổng bằng X (n <= 40)',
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
      explain: 'Thời gian `O(2^(n/2) · n)`, bộ nhớ `O(2^(n/2))`. Số đáp án có thể rất lớn nên biến đếm phải là `long long`.',
    },
  ],
};

export default content;
