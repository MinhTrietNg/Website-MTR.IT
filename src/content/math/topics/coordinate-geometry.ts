import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'coordinate-geometry',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Mỗi điểm trên mặt phẳng có tọa độ `(x, y)`. Đề thường cho tọa độ **nguyên**, và ta cố gắng tính toàn bộ bằng số nguyên để không bị sai số. Bí quyết: thay vì tính diện tích tam giác `S` (có thể lẻ `0.5`), ta tính `2S`, luôn là số nguyên.',
        },
        {
          type: 'p',
          text: 'Với tam giác `A(x1, y1)`, `B(x2, y2)`, `C(x3, y3)`: `2S = |(x2 - x1)(y3 - y1) - (x3 - x1)(y2 - y1)|`. Ví dụ `A(0, 0)`, `B(4, 0)`, `C(0, 3)`: `2S = |4 · 3 - 0 · 0| = 12`, nên `S = 6`. Nếu `2S = 0` thì ba điểm **thẳng hàng**.',
        },
        {
          type: 'p',
          text: 'Hình chữ nhật **song song trục** chỉ cần hai góc: dưới trái `(x1, y1)` và trên phải `(x2, y2)`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'table',
          headers: ['Bài toán', 'Công thức', 'Ghi chú'],
          rows: [
            ['Khoảng cách `AB`', '`sqrt((x2-x1)^2 + (y2-y1)^2)`', 'Chỉ cần so sánh thì so bình phương, khỏi `sqrt`'],
            ['Hai lần diện tích tam giác', '`|(x2-x1)(y3-y1) - (x3-x1)(y2-y1)|`', 'Luôn nguyên; chia 2 khi in'],
            ['Ba điểm thẳng hàng', '`(x2-x1)(y3-y1) == (x3-x1)(y2-y1)`', 'Không chia, không sai số'],
            ['Điểm `(x, y)` trong hình chữ nhật', '`x1 <= x <= x2` và `y1 <= y <= y2`', 'Dùng `<` nếu không tính điểm trên cạnh'],
          ],
        },
        {
          type: 'steps',
          items: [
            'Giao của hai hình chữ nhật `R1`, `R2`: `lx = max(x1, x3)`, `rx = min(x2, x4)`, `ly = max(y1, y3)`, `ry = min(y2, y4)`.',
            'Nếu `lx < rx` và `ly < ry` thì giao có diện tích `(rx - lx)(ry - ly)`; ngược lại diện tích giao bằng 0.',
            'Diện tích phần hợp = `S1 + S2 - S(giao)` (phần giao bị đếm hai lần nên trừ đi một lần).',
            'Ví dụ `R1 = (0, 0)–(4, 3)`, `R2 = (2, 1)–(6, 5)`: giao `(2, 1)–(4, 3)` có diện tích 4; hợp `= 12 + 16 - 4 = 24`.',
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
          title: 'Mẹo cài đặt',
          text: 'Dùng `long long` cho mọi tích tọa độ. In diện tích tam giác từ `2S`: nếu `2S` chẵn in `2S / 2`, nếu lẻ in `2S / 2` kèm `.5`, không cần `double`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Tọa độ tới `10^9` thì tích lên tới `10^18`, `int` sẽ tràn. Đề có thể cho hai góc theo thứ tự bất kỳ: hãy sắp lại để `x1 < x2`, `y1 < y2` trước khi tính. Quên trị tuyệt đối thì diện tích có thể ra số âm.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Diện tích tam giác, thẳng hàng, giao và hợp hai hình chữ nhật',
      source: `// Input: dòng 1: x1 y1 x2 y2 x3 y3 (ba điểm của tam giác)
// dòng 2, 3: mỗi dòng hai góc đối của một hình chữ nhật song song trục
// Output: diện tích tam giác (hoặc COLLINEAR), diện tích giao, diện tích hợp
#include <bits/stdc++.h>
using namespace std;
typedef long long ll;

struct Rect { ll x1, y1, x2, y2; };

Rect readRect() {
    ll a, b, c, d;
    cin >> a >> b >> c >> d;
    // sắp lại để (x1, y1) là góc dưới trái
    return {min(a, c), min(b, d), max(a, c), max(b, d)};
}
ll area(const Rect& r) { return (r.x2 - r.x1) * (r.y2 - r.y1); }

int main() {
    ll x1, y1, x2, y2, x3, y3;
    cin >> x1 >> y1 >> x2 >> y2 >> x3 >> y3;
    ll s2 = llabs((x2 - x1) * (y3 - y1) - (x3 - x1) * (y2 - y1)); // 2 lần diện tích
    if (s2 == 0) cout << "COLLINEAR\\n";
    else cout << s2 / 2 << (s2 % 2 ? ".5" : "") << "\\n";

    Rect a = readRect(), b = readRect();
    ll lx = max(a.x1, b.x1), rx = min(a.x2, b.x2);
    ll ly = max(a.y1, b.y1), ry = min(a.y2, b.y2);
    ll inter = 0;
    if (lx < rx && ly < ry) inter = (rx - lx) * (ry - ly);
    cout << inter << "\\n";
    cout << area(a) + area(b) - inter << "\\n"; // trừ phần đếm hai lần
    return 0;
}
`,
      explain: 'Mọi phép tính là `O(1)` và chỉ dùng số nguyên nên không có sai số. Với tọa độ tới `10^9`, các tích vẫn nằm trong `long long`.',
    },
  ],
};

export default content;
