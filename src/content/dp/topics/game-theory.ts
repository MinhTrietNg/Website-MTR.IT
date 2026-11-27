import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'game-theory',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Hai người chơi lần lượt, ai không đi được nữa thì **thua**. Cả hai đều chơi tối ưu. Hỏi người đi trước thắng hay thua? Mỗi thế cờ (trạng thái) chỉ có thể là **thắng** hoặc **thua** cho người sắp đi.',
        },
        {
          type: 'list',
          items: [
            'Trạng thái **thua**: mọi nước đi đều dẫn tới trạng thái thắng của đối thủ (kể cả khi không có nước đi nào).',
            'Trạng thái **thắng**: có ít nhất một nước đi dẫn tới trạng thái thua của đối thủ.',
          ],
        },
        {
          type: 'p',
          text: 'Ví dụ: một đống `x` viên sỏi, mỗi lượt bốc 1, 2 hoặc 3 viên. `x = 0` thua. `x = 1, 2, 3` thắng (bốc hết). `x = 4` thua vì bốc kiểu gì cũng để lại 1, 2 hoặc 3. Tính tiếp bằng QHĐ ta thấy: thua khi và chỉ khi `x` chia hết cho 4.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Một trò chơi: tính `win[x]` theo thứ tự trạng thái nhỏ trước, dùng hai quy tắc ở trên.',
            '**Nim**: có nhiều đống sỏi, mỗi lượt chọn một đống và bốc bao nhiêu tùy ý (ít nhất 1). Người đi trước thua khi và chỉ khi `a1 xor a2 xor ... xor an = 0`.',
            '**Số Grundy**: `g(x) = mex` của tập `{g(y)}` với `y` là các trạng thái đi tới được từ `x`. `mex` là số tự nhiên nhỏ nhất **không** có trong tập. `g(x) = 0` đúng khi `x` là trạng thái thua.',
            '**Định lý Sprague-Grundy**: khi chơi đồng thời nhiều trò độc lập (mỗi lượt chọn một trò để đi), Grundy của cả ván là XOR các Grundy thành phần. Người đi trước thắng khi XOR khác 0.',
          ],
        },
        {
          type: 'table',
          headers: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8'],
          rows: [
            ['Đi tới được (bốc 1, 2, 3)', '—', '0', '0, 1', '0, 1, 2', '1, 2, 3', '2, 3, 4', '3, 4, 5', '4, 5, 6', '5, 6, 7'],
            ['g(x)', '0', '1', '2', '3', '0', '1', '2', '3', '0'],
            ['Kết quả', 'Thua', 'Thắng', 'Thắng', 'Thắng', 'Thua', 'Thắng', 'Thắng', 'Thắng', 'Thua'],
          ],
        },
        {
          type: 'p',
          text: 'Với hai đống `5` và `6` trong trò bốc 1, 2, 3: `g = 1 xor 2 = 3 ≠ 0`, người đi trước thắng. Nim là trường hợp riêng: không giới hạn số bốc thì `g(x) = x`.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo tìm quy luật',
          text: 'Viết QHĐ tính `g(x)` cho `x` nhỏ rồi in ra. Rất thường gặp quy luật tuần hoàn (như `x mod 4`), giúp giải được cả khi `x` tới `10^18`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Không được cộng hay OR các số Grundy, phải **XOR**. Chỉ dùng định lý khi các trò thật sự độc lập và luật là "không đi được thì thua"; nếu đề đổi thành "không đi được thì thắng" (misère) thì kết luận khác. Mảng đánh dấu khi tính `mex` phải đủ lớn: `g(x)` không vượt quá số nước đi từ `x`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Tổng nhiều trò bốc sỏi với tập nước đi cho trước',
      source: `// Input: n m; m số s1..sm (được bốc đúng si viên); n số a1..an (các đống)
// Output: First nếu người đi trước thắng, Second nếu thua
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    vector<int> s(m), a(n);
    for (int &x : s) cin >> x;
    for (int &x : a) cin >> x;
    int mx = *max_element(a.begin(), a.end());

    vector<int> g(mx + 1, 0);
    for (int x = 1; x <= mx; x++) {
        vector<bool> seen(m + 2, false);  // g(x) <= m nên mảng m + 2 là đủ
        for (int d : s)
            if (d <= x) seen[g[x - d]] = true;
        int v = 0;
        while (seen[v]) v++;              // mex: số nhỏ nhất chưa xuất hiện
        g[x] = v;
    }

    int total = 0;
    for (int x : a) total ^= g[x];        // Sprague-Grundy: XOR các thành phần
    cout << (total != 0 ? "First" : "Second") << "\\n";
    return 0;
}
`,
      explain:
        'Độ phức tạp `O(max(a) * m)` thời gian và `O(max(a))` bộ nhớ. Điểm mấu chốt là tính `mex` cho từng `x` rồi XOR, không phải cộng.',
    },
  ],
};

export default content;
