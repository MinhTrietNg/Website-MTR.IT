import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'game-theory',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Hai người chơi lần lượt, ai không đi được nữa thì thua. Cả hai đều chơi tối ưu. Hỏi người đi trước thắng hay thua? Mỗi thế cờ (trạng thái) chỉ có thể là thắng hoặc thua đối với người sắp đi.',
        },
        {
          type: 'list',
          items: [
            '**Trạng thái thua**: mọi nước đi đều dẫn tới trạng thái thắng của đối thủ, kể cả khi không có nước đi nào.',
            '**Trạng thái thắng**: có ít nhất một nước đi dẫn tới trạng thái thua của đối thủ.',
          ],
        },
        {
          type: 'p',
          text: 'Ví dụ: một đống $x$ viên sỏi, mỗi lượt bốc 1, 2 hoặc 3 viên. Với $x = 0$ thì thua, với $x = 1, 2, 3$ thì thắng vì bốc hết được. Với $x = 4$ thì thua, vì bốc kiểu gì cũng để lại 1, 2 hoặc 3 viên cho đối thủ. Tính tiếp bằng quy hoạch động, ta thấy $x$ thua khi và chỉ khi $x$ chia hết cho 4.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            '**Một trò chơi**: tính $\\mathit{win}[x]$ theo thứ tự từ trạng thái nhỏ tới trạng thái lớn, dùng hai quy tắc ở trên.',
            '**Nim**: có nhiều đống sỏi, mỗi lượt chọn một đống và bốc bao nhiêu tùy ý (ít nhất 1). Người đi trước thua khi và chỉ khi $a[1] \\oplus a[2] \\oplus \\cdots \\oplus a[n] = 0$, với $\\oplus$ là phép XOR (trong C++ viết `^`).',
            '**Số Grundy**: $g(x)$ bằng $\\operatorname{mex}$ của tập các giá trị $g(y)$, với $y$ chạy qua mọi trạng thái đi tới được từ $x$. Ở đây $\\operatorname{mex}$ của một tập là số tự nhiên nhỏ nhất không có trong tập. Trạng thái $x$ thua khi và chỉ khi $g(x) = 0$.',
            '**Định lý Sprague-Grundy**: khi chơi đồng thời nhiều trò độc lập (mỗi lượt chọn một trò để đi), số Grundy của cả ván là XOR các số Grundy thành phần. Người đi trước thắng khi XOR này khác 0.',
          ],
        },
        {
          type: 'p',
          text: 'Bảng dưới tính $g(x)$ cho trò bốc 1, 2 hoặc 3 viên ở ví dụ trên.',
        },
        {
          type: 'table',
          headers: ['$x$', '0', '1', '2', '3', '4', '5', '6', '7', '8'],
          rows: [
            ['Đi tới được', '—', '0', '0, 1', '0, 1, 2', '1, 2, 3', '2, 3, 4', '3, 4, 5', '4, 5, 6', '5, 6, 7'],
            ['$g(x)$', '0', '1', '2', '3', '0', '1', '2', '3', '0'],
            ['Kết quả', 'Thua', 'Thắng', 'Thắng', 'Thắng', 'Thua', 'Thắng', 'Thắng', 'Thắng', 'Thua'],
          ],
        },
        {
          type: 'p',
          text: 'Với hai đống 5 và 6 viên trong trò bốc 1, 2, 3, ta có $g(5) \\oplus g(6) = 1 \\oplus 2 = 3 \\ne 0$, nên người đi trước thắng. Nim là trường hợp riêng: khi không giới hạn số viên bốc thì $g(x) = x$.',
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
          text: 'Viết quy hoạch động tính $g(x)$ cho các $x$ nhỏ rồi in ra. Kết quả thường có quy luật tuần hoàn, ví dụ chỉ phụ thuộc số dư khi chia $x$ cho 4. Nhờ đó bài giải được cả khi $x$ tới $10^{18}$.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Phải XOR các số Grundy, không được cộng hay OR. Chỉ dùng định lý khi các trò độc lập với nhau và ai không đi được thì thua. Nếu đề đổi thành ai không đi được thì thắng (misère) thì kết luận khác. Mảng đánh dấu khi tính $\\operatorname{mex}$ phải đủ lớn, vì $g(x)$ không vượt quá số nước đi từ $x$.',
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
        'Gọi $A$ là số sỏi của đống lớn nhất (trong code là `mx`). Độ phức tạp là $O(A m)$ thời gian và $O(A)$ bộ nhớ. Với mỗi $x$, chương trình tính $\\operatorname{mex}$ rồi XOR các kết quả, không cộng.',
    },
  ],
};

export default content;
