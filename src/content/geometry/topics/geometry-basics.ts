import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'geometry-basics',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Hình học tính toán biến mọi câu hỏi "trái hay phải", "song song hay không", "xa bao nhiêu" thành vài phép nhân, cộng trên tọa độ. Ta lưu điểm bằng `struct Point { long long x, y; }` và coi hiệu hai điểm `B - A` là **vector** đi từ A tới B.',
        },
        {
          type: 'p',
          text: 'Hai công cụ cốt lõi: **tích vô hướng** `dot(u, v) = u.x*v.x + u.y*v.y` cho biết góc giữa hai vector nhọn (dương), vuông (bằng 0) hay tù (âm); **tích có hướng** `cross(u, v) = u.x*v.y - u.y*v.x` cho biết v nằm bên trái (dương), bên phải (âm) hay cùng phương (bằng 0) với u. Trị tuyệt đối của `cross` bằng diện tích hình bình hành dựng trên u, v.',
        },
        {
          type: 'p',
          text: 'Ví dụ: A(0,0), B(4,0), C(1,3). Có `AB = (4,0)`, `AC = (1,3)`, `cross(AB, AC) = 4*3 - 0*1 = 12 > 0` nên đi A → B → C là quay ngược chiều kim đồng hồ (CCW), C nằm bên trái AB. Khoảng cách từ C tới đường AB là `|12| / |AB| = 12 / 4 = 3`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'table',
          headers: ['Phép toán', 'Công thức', 'Dùng để'],
          rows: [
            ['Vector AB', '`B - A = (B.x-A.x, B.y-A.y)`', 'Biểu diễn hướng và độ dài đoạn AB'],
            ['Tích vô hướng', '`u.x*v.x + u.y*v.y`', 'Góc nhọn/vuông/tù, chiếu điểm lên đường'],
            ['Tích có hướng', '`u.x*v.y - u.y*v.x`', 'Trái/phải/thẳng hàng, diện tích'],
            ['Hướng quay `ccw(A,B,C)`', 'dấu của `cross(B-A, C-A)`', '+1 trái, -1 phải, 0 thẳng hàng'],
            ['Khoảng cách C tới đường AB', '`|cross(B-A, C-A)| / |B-A|`', 'Diện tích chia cạnh đáy'],
          ],
        },
        {
          type: 'steps',
          items: [
            'Đọc tọa độ nguyên vào `long long` và tính mọi thứ bằng số nguyên: `cross`, `dot`, so sánh khoảng cách bằng **bình phương** khoảng cách.',
            'Chỉ khi đề bắt in số thực (khoảng cách, giao điểm) mới chuyển sang `double`/`long double`, và làm điều đó ở **bước cuối cùng**.',
            'Nếu dữ liệu vào đã là số thực thì so sánh với `0` qua ngưỡng `eps` (ví dụ `1e-9`): coi `|x| < eps` là bằng 0.',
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
          text: 'Viết sẵn một khuôn `Point` gồm `operator-`, `cross`, `dot`, `ccw` và dùng lại cho mọi bài hình. Hầu hết bài giao đoạn, đa giác, bao lồi đều chỉ cần đúng bộ này.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Tọa độ tới `1e9` thì `cross` có thể tới `2e18`, vẫn vừa `long long` nhưng dùng `int` là tràn. Đừng dùng `double` cho phép kiểm tra trái/phải khi tọa độ nguyên: sai số có thể làm dấu bị đảo đúng ở trường hợp thẳng hàng.',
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
      explain: 'Mỗi phép toán là O(1). Mọi phép so sánh dấu làm trên `long long` nên không có sai số; chỉ dòng in khoảng cách mới dùng `long double` (giả sử A khác B).',
    },
  ],
};

export default content;
