import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'segment-intersection',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán: cho hai đoạn AB và CD, hỏi chúng có điểm chung không. Ý chính: hai đoạn cắt nhau "ngang qua nhau" khi **C và D nằm ở hai phía của đường AB**, đồng thời **A và B nằm ở hai phía của đường CD**. "Hai phía" kiểm tra bằng dấu của tích có hướng `ccw`: hai dấu trái nhau.',
        },
        {
          type: 'p',
          text: 'Phần khó là các trường hợp chạm: một đầu mút nằm trên đoạn kia, hoặc bốn điểm thẳng hàng. Khi đó ta dùng phép **điểm P nằm trên đoạn AB**: `cross(B-A, P-A) == 0` (thẳng hàng) và `dot(A-P, B-P) <= 0` (P nằm giữa A và B, kể cả trùng đầu mút).',
        },
        {
          type: 'p',
          text: 'Ví dụ: AB từ (0,0) tới (4,4), CD từ (0,4) tới (4,0). `ccw(A,B,C) = +1`, `ccw(A,B,D) = -1`, `ccw(C,D,A) = -1`, `ccw(C,D,B) = +1`: cả hai cặp trái dấu nên cắt nhau, tại (2,2). Còn (0,0)-(2,0) và (3,0)-(5,0) thẳng hàng nhưng rời nhau: không cắt.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Tính `o1 = ccw(A,B,C)`, `o2 = ccw(A,B,D)`, `o3 = ccw(C,D,A)`, `o4 = ccw(C,D,B)`.',
            'Nếu `o1*o2 < 0` và `o3*o4 < 0`: cắt nhau tại đúng một điểm nằm trong cả hai đoạn.',
            'Ngược lại, nếu C hoặc D nằm trên đoạn AB, hoặc A hoặc B nằm trên đoạn CD: có điểm chung (chạm đầu mút hoặc chồng lên nhau khi thẳng hàng).',
            'Các trường hợp còn lại: không cắt.',
            'Muốn tìm giao điểm hai **đường thẳng** AB và CD: nếu `cross(B-A, D-C) != 0` thì giao điểm là `A + (B-A)*t` với `t = cross(C-A, D-C) / cross(B-A, D-C)`. Mẫu bằng 0 nghĩa là song song hoặc trùng nhau.',
          ],
        },
        {
          type: 'table',
          headers: ['Tình huống', 'Dấu ccw', 'Kết luận'],
          rows: [
            ['Cắt chéo nhau', '`o1*o2 < 0`, `o3*o4 < 0`', 'Có, 1 điểm'],
            ['Đầu mút chạm đoạn kia', 'Một giá trị bằng 0, điểm đó nằm trên đoạn', 'Có'],
            ['Thẳng hàng, chồng lên nhau', 'Cả bốn bằng 0, có đầu mút nằm trên đoạn kia', 'Có, có thể vô số điểm'],
            ['Thẳng hàng, rời nhau', 'Cả bốn bằng 0, không đầu mút nào nằm trên đoạn kia', 'Không'],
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
          text: 'Toàn bộ phần **kiểm tra** cắt/không cắt làm bằng số nguyên. Chỉ khi cần in tọa độ giao điểm mới chia ra số thực, và chia một lần ở cuối.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Chỉ kiểm tra "hai phía" mà quên trường hợp thẳng hàng sẽ trả lời sai khi bốn điểm cùng nằm trên một đường. Đừng nhân `o1*o2` khi o là giá trị `cross` gốc (tới 1e18): nhân hai số đó tràn `long long`, hãy đổi về dấu -1/0/+1 trước.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Kiểm tra hai đoạn cắt nhau và tìm giao điểm',
      source: `// Input: q, sau đó q dòng ax ay bx by cx cy dx dy (tọa độ nguyên)
// Output: NO / YES (thẳng hàng hoặc song song mà chạm) / YES x y (giao tại 1 điểm)
#include <bits/stdc++.h>
using namespace std;

struct Point {
    long long x, y;
    Point operator-(const Point& o) const { return {x - o.x, y - o.y}; }
};
long long cross(Point u, Point v) { return u.x * v.y - u.y * v.x; }
long long dot(Point u, Point v) { return u.x * v.x + u.y * v.y; }
int ccw(Point a, Point b, Point c) {
    long long v = cross(b - a, c - a);
    return (v > 0) - (v < 0); // chỉ lấy dấu, tránh tràn khi nhân
}
// P nằm trên đoạn AB (kể cả đầu mút)
bool onSeg(Point p, Point a, Point b) {
    return cross(b - a, p - a) == 0 && dot(a - p, b - p) <= 0;
}
bool intersect(Point a, Point b, Point c, Point d) {
    int o1 = ccw(a, b, c), o2 = ccw(a, b, d);
    int o3 = ccw(c, d, a), o4 = ccw(c, d, b);
    if (o1 * o2 < 0 && o3 * o4 < 0) return true;
    return onSeg(c, a, b) || onSeg(d, a, b) || onSeg(a, c, d) || onSeg(b, c, d);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int q;
    cin >> q;
    cout << fixed << setprecision(6);
    while (q--) {
        Point a, b, c, d;
        cin >> a.x >> a.y >> b.x >> b.y >> c.x >> c.y >> d.x >> d.y;
        if (!intersect(a, b, c, d)) { cout << "NO\\n"; continue; }
        long long den = cross(b - a, d - c);
        if (den == 0) { cout << "YES\\n"; continue; } // song song / thẳng hàng
        // Giao điểm hai đường thẳng: A + (B - A) * t
        long double t = (long double)cross(c - a, d - c) / den;
        cout << "YES " << a.x + (b.x - a.x) * t << " " << a.y + (b.y - a.y) * t << "\\n";
    }
    return 0;
}
`,
      explain: 'Mỗi truy vấn O(1). Phần quyết định cắt hay không hoàn toàn bằng số nguyên; chỉ việc in tọa độ giao điểm dùng `long double`.',
    },
  ],
};

export default content;
