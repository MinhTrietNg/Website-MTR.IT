import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'coordinate-geometry',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Mỗi điểm trên mặt phẳng có tọa độ $(x, y)$. Đề thường cho tọa độ nguyên, và ta cố tính mọi thứ bằng số nguyên để không bị sai số. Diện tích tam giác $S$ có thể có phần lẻ $0{,}5$, nên ta tính $2S$, luôn là số nguyên.',
        },
        {
          type: 'p',
          text: 'Giá trị tuyệt đối của $t$ ký hiệu là $\\lvert t \\rvert$. Với tam giác có ba đỉnh $A(x_1, y_1)$, $B(x_2, y_2)$, $C(x_3, y_3)$, ta có:',
        },
        {
          type: 'math',
          tex: '2S = \\lvert (x_2 - x_1)(y_3 - y_1) - (x_3 - x_1)(y_2 - y_1) \\rvert',
          caption: 'Hai lần diện tích tam giác ABC',
        },
        {
          type: 'p',
          text: 'Ví dụ $A(0, 0)$, $B(4, 0)$, $C(0, 3)$ cho $2S = \\lvert 4 \\cdot 3 - 0 \\cdot 0 \\rvert = 12$, nên $S = 6$. Nếu $2S = 0$ thì ba điểm **thẳng hàng**.',
        },
        {
          type: 'p',
          text: 'Hình chữ nhật **song song trục** có các cạnh song song với hai trục tọa độ. Hình này chỉ cần lưu hai góc: góc dưới trái $(x_1, y_1)$ và góc trên phải $(x_2, y_2)$.',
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
            [
              'Khoảng cách $A B$',
              '$\\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}$',
              'Chỉ cần so sánh thì so bình phương, không cần gọi `sqrt`',
            ],
            [
              'Hai lần diện tích tam giác',
              '$\\lvert (x_2 - x_1)(y_3 - y_1) - (x_3 - x_1)(y_2 - y_1) \\rvert$',
              'Luôn nguyên; chia 2 khi in',
            ],
            [
              'Ba điểm thẳng hàng',
              '$(x_2 - x_1)(y_3 - y_1) = (x_3 - x_1)(y_2 - y_1)$',
              'Không chia, không sai số',
            ],
            [
              'Điểm $(x, y)$ trong hình chữ nhật',
              '$x_1 \\le x \\le x_2$ và $y_1 \\le y \\le y_2$',
              'Dùng $<$ nếu không tính điểm trên cạnh',
            ],
          ],
        },
        {
          type: 'p',
          text: 'Xét hai hình chữ nhật song song trục $R_1$ và $R_2$. Hình $R_1$ có góc dưới trái $(x_1, y_1)$, góc trên phải $(x_2, y_2)$; hình $R_2$ có góc dưới trái $(x_3, y_3)$, góc trên phải $(x_4, y_4)$.',
        },
        {
          type: 'steps',
          items: [
            'Tính tọa độ bốn cạnh của phần giao: $\\mathit{lx} = \\max(x_1, x_3)$, $\\mathit{rx} = \\min(x_2, x_4)$, $\\mathit{ly} = \\max(y_1, y_3)$, $\\mathit{ry} = \\min(y_2, y_4)$.',
            'Nếu $\\mathit{lx} < \\mathit{rx}$ và $\\mathit{ly} < \\mathit{ry}$ thì phần giao có diện tích $(\\mathit{rx} - \\mathit{lx})(\\mathit{ry} - \\mathit{ly})$. Ngược lại, diện tích phần giao bằng 0.',
            'Diện tích phần hợp bằng tổng diện tích hai hình trừ diện tích phần giao, vì phần giao bị đếm hai lần.',
          ],
        },
        {
          type: 'p',
          text: 'Ví dụ $R_1$ có hai góc $(0, 0)$, $(4, 3)$ và $R_2$ có hai góc $(2, 1)$, $(6, 5)$. Phần giao có hai góc $(2, 1)$, $(4, 3)$ và diện tích 4. Diện tích phần hợp là $12 + 16 - 4 = 24$.',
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
          text: 'Dùng `long long` cho mọi tích tọa độ. Diện tích tam giác in được từ $2S$ mà không cần `double`: in thương nguyên của $2S$ chia 2, rồi in thêm `.5` nếu $2S$ lẻ.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Tọa độ tới $10^9$ thì tích lên tới $10^{18}$, kiểu `int` sẽ tràn. Đề có thể cho hai góc theo thứ tự bất kỳ, nên sắp lại để $x_1 < x_2$ và $y_1 < y_2$ trước khi tính. Quên lấy giá trị tuyệt đối thì diện tích có thể ra số âm.',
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
      explain:
        'Mọi phép tính đều $O(1)$ và chỉ dùng số nguyên nên không có sai số. Với tọa độ tới $10^9$, các tích vẫn nằm trong `long long`.',
    },
  ],
};

export default content;
