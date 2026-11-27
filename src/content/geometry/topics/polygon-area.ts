import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'polygon-area',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Công thức shoelace (dây giày):** với đa giác đỉnh P0, P1, ..., P(n-1) theo thứ tự quanh biên, `2S = |cross(P0,P1) + cross(P1,P2) + ... + cross(P(n-1),P0)|`. Mỗi số hạng là diện tích có dấu của tam giác gốc tọa độ với một cạnh; phần thừa bên ngoài tự triệt tiêu. Tổng không lấy trị tuyệt đối dương khi đỉnh xếp ngược chiều kim đồng hồ.',
        },
        {
          type: 'p',
          text: '**Định lý Pick:** đa giác có đỉnh nguyên, diện tích S, có B điểm nguyên trên biên và I điểm nguyên bên trong thì `S = I + B/2 - 1`. Cạnh nối (x1,y1) với (x2,y2) chứa `gcd(|x2-x1|, |y2-y1|)` điểm nguyên nếu không tính một đầu mút, nên B là tổng các gcd đó.',
        },
        {
          type: 'p',
          text: 'Ví dụ hình vuông (0,0), (4,0), (4,4), (0,4): `2S = 0 + 16 + 16 + 0 = 32`, S = 16. B = 4+4+4+4 = 16. Suy ra `I = S - B/2 + 1 = 16 - 8 + 1 = 9`, đúng là lưới 3x3 điểm bên trong.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Diện tích: cộng `cross(P[i], P[(i+1) % n])` vào `long long`, lấy trị tuyệt đối được `2S` (luôn là số nguyên).',
            'Điểm nguyên: `B = tổng gcd(|dx|, |dy|)` các cạnh, rồi `I = (2S - B + 2) / 2`.',
            'Điểm Q trong/trên/ngoài **bằng tia**: trước hết, nếu Q nằm trên cạnh nào thì trả lời TRÊN BIÊN.',
            'Bắn tia từ Q sang phải. Với mỗi cạnh AB mà đúng một đầu có `y > Q.y` (cạnh vắt qua đường ngang của Q), kiểm tra giao điểm có nằm bên phải Q không bằng dấu `cross(B-A, Q-A)`.',
            'Số lần cắt lẻ thì Q ở TRONG, chẵn thì Q ở NGOÀI.',
            '**Số vòng (winding number):** đi một vòng theo biên, cộng +1 khi cạnh đi lên vượt qua tia và Q ở bên trái cạnh, -1 khi cạnh đi xuống và Q ở bên phải. Khác 0 là ở trong. Với đa giác đơn, hai cách cho cùng kết quả.',
          ],
        },
        {
          type: 'table',
          headers: ['Cách', 'Đếm gì', 'Điểm mạnh'],
          rows: [
            ['Tia (chẵn - lẻ)', 'Số cạnh bị tia cắt', 'Ngắn, dễ viết'],
            ['Số vòng (winding)', 'Số vòng biên quấn quanh Q, có dấu', 'Đúng cả khi biên tự cắt theo nghĩa "bị quấn"'],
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
          text: 'Giữ `2S` dạng số nguyên đến cuối: in `2S/2` rồi thêm `.5` nếu `2S` lẻ, thay vì chia `double`. Điều kiện "đúng một đầu có y > Q.y" (nửa mở) tự xử lý trường hợp tia đi qua đúng đỉnh đa giác.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Các đỉnh phải được cho **theo thứ tự quanh biên**; nếu đề cho lộn xộn thì shoelace sai. Quên kiểm tra điểm trên biên trước khi bắn tia sẽ cho kết quả TRONG/NGOÀI ngẫu nhiên với điểm nằm trên cạnh.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Shoelace, định lý Pick và điểm trong đa giác',
      source: `// Input: n, n đỉnh theo thứ tự quanh biên; q, rồi q điểm truy vấn (tọa độ nguyên)
// Output: diện tích, số điểm nguyên trên biên B, bên trong I; mỗi truy vấn IN/ON/OUT
#include <bits/stdc++.h>
using namespace std;

struct Point {
    long long x, y;
    Point operator-(const Point& o) const { return {x - o.x, y - o.y}; }
};
long long cross(Point u, Point v) { return u.x * v.y - u.y * v.x; }
long long dot(Point u, Point v) { return u.x * v.x + u.y * v.y; }
bool onSeg(Point p, Point a, Point b) {
    return cross(b - a, p - a) == 0 && dot(a - p, b - p) <= 0;
}

int n;
vector<Point> P;

// 1: trong, 0: trên biên, -1: ngoài (bắn tia sang phải)
int inside(Point q) {
    bool in = false;
    for (int i = 0; i < n; i++) {
        Point a = P[i], b = P[(i + 1) % n];
        if (onSeg(q, a, b)) return 0;
        if ((a.y > q.y) != (b.y > q.y)) {          // cạnh vắt qua đường ngang của q
            long long c = cross(b - a, q - a);
            if ((c > 0) == (b.y > a.y)) in = !in;  // giao điểm nằm bên phải q
        }
    }
    return in ? 1 : -1;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n;
    P.resize(n);
    for (auto& p : P) cin >> p.x >> p.y;

    long long twiceS = 0, B = 0;
    for (int i = 0; i < n; i++) {
        Point a = P[i], b = P[(i + 1) % n];
        twiceS += cross(a, b);
        B += __gcd(llabs(b.x - a.x), llabs(b.y - a.y));
    }
    twiceS = llabs(twiceS);
    long long I = (twiceS - B + 2) / 2; // Pick: S = I + B/2 - 1
    cout << twiceS / 2 << (twiceS % 2 ? ".5" : "") << " " << B << " " << I << "\\n";

    int q;
    cin >> q;
    while (q--) {
        Point t;
        cin >> t.x >> t.y;
        int r = inside(t);
        cout << (r == 1 ? "IN" : r == 0 ? "ON" : "OUT") << "\\n";
    }
    return 0;
}
`,
      explain: 'Diện tích và Pick O(n); mỗi truy vấn điểm trong đa giác O(n). Mọi phép tính đều bằng số nguyên `long long`, không có sai số.',
    },
  ],
};

export default content;
