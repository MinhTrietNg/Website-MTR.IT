import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'segment-intersection',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Cho hai đoạn thẳng $A B$ và $C D$, cần biết chúng có điểm chung hay không. Hai đoạn cắt chéo nhau khi $C$ và $D$ nằm ở hai phía của đường thẳng $A B$, đồng thời $A$ và $B$ nằm ở hai phía của đường thẳng $C D$.',
        },
        {
          type: 'p',
          text: 'Hai điểm $C$, $D$ nằm ở hai phía của đường thẳng $A B$ khi $\\overrightarrow{A B} \\times \\overrightarrow{A C}$ và $\\overrightarrow{A B} \\times \\overrightarrow{A D}$ trái dấu. Hàm `ccw` của bài trước trả về đúng dấu này: 1 nếu dương, $-1$ nếu âm, 0 nếu bằng 0.',
        },
        {
          type: 'p',
          text: 'Phần khó là các trường hợp chạm: một đầu mút nằm trên đoạn kia, hoặc cả bốn điểm thẳng hàng. Khi đó ta cần kiểm tra điểm $P$ có nằm trên đoạn $A B$ hay không (hàm `onSeg` trong code mẫu). Điểm $P$ nằm trên đoạn $A B$, kể cả trùng đầu mút, khi thỏa cả hai điều kiện:',
        },
        {
          type: 'list',
          items: [
            'Thẳng hàng: $\\overrightarrow{A B} \\times \\overrightarrow{A P} = 0$.',
            'Nằm giữa $A$ và $B$: $\\overrightarrow{P A} \\cdot \\overrightarrow{P B} \\le 0$.',
          ],
        },
        {
          type: 'p',
          text: 'Ví dụ với $A(0, 0)$, $B(4, 4)$, $C(0, 4)$, $D(4, 0)$. Ta có $\\operatorname{ccw}(A, B, C) = 1$ và $\\operatorname{ccw}(A, B, D) = -1$, còn $\\operatorname{ccw}(C, D, A) = -1$ và $\\operatorname{ccw}(C, D, B) = 1$. Cả hai cặp đều trái dấu, nên hai đoạn cắt nhau tại $(2, 2)$. Ngược lại, đoạn từ $(0, 0)$ tới $(2, 0)$ và đoạn từ $(3, 0)$ tới $(5, 0)$ thẳng hàng nhưng rời nhau, nên không cắt.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Tính `o1 = ccw(A, B, C)`, `o2 = ccw(A, B, D)`, `o3 = ccw(C, D, A)`, `o4 = ccw(C, D, B)`.',
            'Nếu `o1 * o2 < 0` và `o3 * o4 < 0` thì hai đoạn cắt nhau tại đúng một điểm nằm trong cả hai đoạn.',
            'Ngược lại, xét xem $C$ hoặc $D$ có nằm trên đoạn $A B$ không, và $A$ hoặc $B$ có nằm trên đoạn $C D$ không. Nếu có thì hai đoạn có điểm chung: chạm ở đầu mút, hoặc chồng lên nhau khi thẳng hàng.',
            'Mọi trường hợp còn lại là không cắt.',
          ],
        },
        {
          type: 'table',
          headers: ['Tình huống', 'Dấu của ccw', 'Kết luận'],
          rows: [
            ['Cắt chéo nhau', '`o1 * o2 < 0`, `o3 * o4 < 0`', 'Có, một điểm'],
            ['Đầu mút chạm đoạn kia', 'Một giá trị bằng 0 và điểm ứng với nó nằm trên đoạn kia', 'Có'],
            ['Thẳng hàng, chồng lên nhau', 'Cả bốn bằng 0, có đầu mút nằm trên đoạn kia', 'Có, có thể vô số điểm'],
            ['Thẳng hàng, rời nhau', 'Cả bốn bằng 0, không đầu mút nào nằm trên đoạn kia', 'Không'],
          ],
        },
        {
          type: 'p',
          text: 'Muốn tìm giao điểm của hai đường thẳng $A B$ và $C D$, ta viết giao điểm dưới dạng $A + t \\overrightarrow{A B}$. Khi $\\overrightarrow{A B} \\times \\overrightarrow{C D} \\ne 0$, tham số $t$ bằng:',
        },
        {
          type: 'math',
          tex: 't = \\frac{\\overrightarrow{A C} \\times \\overrightarrow{C D}}{\\overrightarrow{A B} \\times \\overrightarrow{C D}}',
          caption: 'Tham số của giao điểm hai đường thẳng',
        },
        {
          type: 'p',
          text: 'Mẫu số bằng 0 nghĩa là hai đường thẳng song song hoặc trùng nhau.',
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
          text: 'Toàn bộ phần kiểm tra cắt hay không cắt làm bằng số nguyên. Chỉ khi cần in tọa độ giao điểm mới chia ra số thực, và chỉ chia một lần ở cuối.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Chỉ kiểm tra hai phía mà quên trường hợp thẳng hàng thì sẽ trả lời sai khi bốn điểm cùng nằm trên một đường thẳng. Không nhân trực tiếp hai giá trị `cross` gốc: mỗi giá trị có thể tới $10^{18}$, nên tích của chúng tràn `long long`. Đổi mỗi giá trị về dấu $-1$, 0 hoặc 1 rồi mới nhân, như hàm `ccw` đã làm.',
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
      explain: 'Mỗi truy vấn chạy trong $O(1)$. Phần quyết định có cắt hay không dùng toàn số nguyên; riêng việc in tọa độ giao điểm mới dùng `long double`.',
    },
  ],
};

export default content;
