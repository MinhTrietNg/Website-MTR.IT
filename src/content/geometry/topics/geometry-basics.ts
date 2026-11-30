import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'geometry-basics',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Hình học tính toán trả lời các câu hỏi về vị trí chỉ bằng vài phép nhân và phép cộng trên tọa độ. Đó là những câu hỏi như điểm nằm bên trái hay bên phải một đường, hai đường có song song không, hai điểm cách nhau bao xa.',
        },
        {
          type: 'p',
          text: 'Trong code, mỗi điểm là một `struct Point { long long x, y; }`. Hiệu hai điểm $B - A$ là **vector** đi từ $A$ tới $B$, ký hiệu $\\overrightarrow{A B}$. Với hai vector $\\vec{u} = (x_u, y_u)$ và $\\vec{v} = (x_v, y_v)$, có hai phép tính dùng trong hầu hết bài hình:',
        },
        {
          type: 'list',
          items: [
            '**Tích vô hướng**: $\\vec{u} \\cdot \\vec{v} = x_u x_v + y_u y_v$, trong code là hàm `dot(u, v)`. Số này dương khi góc giữa hai vector nhọn, bằng 0 khi vuông, âm khi tù.',
            '**Tích có hướng**: $\\vec{u} \\times \\vec{v} = x_u y_v - x_v y_u$, trong code là hàm `cross(u, v)`. Số này dương khi $\\vec{v}$ nằm bên trái $\\vec{u}$, âm khi nằm bên phải, bằng 0 khi hai vector cùng phương.',
          ],
        },
        {
          type: 'p',
          text: 'Trị tuyệt đối của tích có hướng, viết là $\\lvert \\vec{u} \\times \\vec{v} \\rvert$, bằng diện tích hình bình hành dựng trên $\\vec{u}$ và $\\vec{v}$. Tương tự, $\\lvert \\overrightarrow{A B} \\rvert$ là độ dài đoạn $A B$.',
        },
        {
          type: 'p',
          text: 'Ví dụ với $A(0, 0)$, $B(4, 0)$, $C(1, 3)$. Ta có $\\overrightarrow{A B} = (4, 0)$ và $\\overrightarrow{A C} = (1, 3)$, nên $\\overrightarrow{A B} \\times \\overrightarrow{A C} = 4 \\cdot 3 - 0 \\cdot 1 = 12$. Số này dương, nên đi $A \\to B \\to C$ là quay ngược chiều kim đồng hồ (CCW) và $C$ nằm bên trái $A B$. Khoảng cách từ $C$ tới đường thẳng $A B$ bằng diện tích hình bình hành chia cho độ dài đáy, tức $12 / \\lvert \\overrightarrow{A B} \\rvert = 12 / 4 = 3$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'table',
          headers: ['Đại lượng', 'Công thức', 'Dùng để'],
          rows: [
            ['Vector $\\overrightarrow{A B}$', '$B - A = (x_B - x_A,\\ y_B - y_A)$', 'Biểu diễn hướng và độ dài đoạn $A B$'],
            ['Tích vô hướng', '$\\vec{u} \\cdot \\vec{v} = x_u x_v + y_u y_v$', 'Xét góc nhọn, vuông hay tù; chiếu điểm lên đường thẳng'],
            ['Tích có hướng', '$\\vec{u} \\times \\vec{v} = x_u y_v - x_v y_u$', 'Xét trái, phải hay thẳng hàng; tính diện tích'],
            ['Hướng quay của $A$, $B$, $C$ (hàm `ccw`)', 'Dấu của $\\overrightarrow{A B} \\times \\overrightarrow{A C}$', '$+1$ nếu bên trái, $-1$ nếu bên phải, 0 nếu thẳng hàng'],
            ['Khoảng cách từ $C$ tới đường thẳng $A B$', '$\\lvert \\overrightarrow{A B} \\times \\overrightarrow{A C} \\rvert / \\lvert \\overrightarrow{A B} \\rvert$', 'Diện tích hình bình hành chia độ dài đáy'],
          ],
        },
        {
          type: 'steps',
          items: [
            'Đọc tọa độ nguyên vào `long long` và tính mọi thứ bằng số nguyên, gồm `cross`, `dot` và cả phép so sánh khoảng cách. Muốn so sánh hai khoảng cách thì so sánh bình phương của chúng.',
            'Chỉ khi đề bắt in số thực, như khoảng cách hay tọa độ giao điểm, mới chuyển sang `double` hoặc `long double`. Việc chuyển này làm ở bước cuối cùng.',
            'Nếu dữ liệu vào đã là số thực thì so sánh với 0 qua ngưỡng `eps`, ví dụ `1e-9`. Số có trị tuyệt đối nhỏ hơn `eps` được coi là bằng 0.',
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
          title: 'Mẹo',
          text: 'Viết sẵn một khuôn `Point` gồm `operator-`, `cross`, `dot`, `ccw` và dùng lại cho mọi bài hình. Phần lớn bài giao đoạn thẳng, đa giác, bao lồi chỉ cần đúng bộ này.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Khi $\\lvert x \\rvert, \\lvert y \\rvert \\le 10^9$, mỗi thành phần của vector như $\\overrightarrow{A B}$ tới $2 \\cdot 10^9$, nên $\\overrightarrow{A B} \\times \\overrightarrow{A C}$ có thể tới $4 \\cdot 10^{18}$, còn `dot` có thể tới $8 \\cdot 10^{18}$. Cả hai vẫn vừa `long long` (tối đa khoảng $9{,}2 \\cdot 10^{18}$) nhưng đã sát giới hạn, cộng thêm vào là dễ tràn; dùng `int` thì tràn ngay. Khi tọa độ nguyên, không dùng `double` để xét trái hay phải. Sai số có thể biến kết quả bằng 0 của ba điểm thẳng hàng thành một số dương hoặc âm sát 0.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Hướng quay, tích vô hướng và khoảng cách tới đường thẳng',
      source: `// Input: 6 số nguyên ax ay bx by cx cy (|tọa độ| <= 1e9)
// Output: cross(AB, AC), hướng quay A->B->C, dot(AB, AC), khoảng cách C tới đường AB
#include <bits/stdc++.h>
using namespace std;

struct Point {
    long long x, y;
    Point operator-(const Point& o) const { return {x - o.x, y - o.y}; }
};

long long cross(Point u, Point v) { return u.x * v.y - u.y * v.x; }
long long dot(Point u, Point v) { return u.x * v.x + u.y * v.y; }

// +1: C bên trái AB (CCW), -1: bên phải (CW), 0: thẳng hàng
int ccw(Point a, Point b, Point c) {
    long long v = cross(b - a, c - a);
    return (v > 0) - (v < 0);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    Point a, b, c;
    cin >> a.x >> a.y >> b.x >> b.y >> c.x >> c.y;

    long long cr = cross(b - a, c - a);
    cout << cr << "\\n";
    int t = ccw(a, b, c);
    if (t > 0) cout << "LEFT\\n";
    else if (t < 0) cout << "RIGHT\\n";
    else cout << "COLLINEAR\\n";
    cout << dot(b - a, c - a) << "\\n";

    // Chỉ đổi sang số thực ở bước cuối: diện tích hình bình hành / độ dài đáy
    long double len = sqrtl((long double)dot(b - a, b - a));
    cout << fixed << setprecision(6) << fabsl((long double)cr) / len << "\\n";
    return 0;
}
`,
      explain: 'Mỗi phép tính chạy trong $O(1)$. Mọi phép xét dấu làm trên `long long` nên không có sai số. Chỉ dòng in khoảng cách mới dùng `long double`, với giả thiết $A$ khác $B$.',
    },
  ],
};

export default content;
