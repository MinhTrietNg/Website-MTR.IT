import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'polygon-area',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Công thức diện tích Gauss** (shoelace, dây giày) tính diện tích $S$ của đa giác có các đỉnh $P[0], P[1], \\dots, P[n-1]$ xếp theo thứ tự quanh biên. Coi mỗi đỉnh là một vector đi từ gốc tọa độ và quy ước $P[n] = P[0]$:',
        },
        {
          type: 'math',
          tex: '2S = \\left\\lvert \\sum_{i=0}^{n-1} P[i] \\times P[i+1] \\right\\rvert',
          caption: 'Công thức diện tích Gauss',
        },
        {
          type: 'p',
          text: 'Dấu xích-ma trong công thức là tổng theo $i$ từ 0 đến $n - 1$, còn $\\lvert x \\rvert$ là trị tuyệt đối của $x$. Mỗi số hạng $P[i] \\times P[i+1]$ là tích có hướng, bằng hai lần diện tích có dấu của tam giác tạo bởi gốc tọa độ và một cạnh. Phần diện tích nằm ngoài đa giác được cộng rồi lại bị trừ, nên tự triệt tiêu. Khi các đỉnh xếp ngược chiều kim đồng hồ, tổng trước khi lấy trị tuyệt đối đã dương.',
        },
        {
          type: 'p',
          text: '**Định lý Pick**: đa giác có đỉnh nguyên, diện tích $S$, có $B$ điểm nguyên trên biên và $I$ điểm nguyên bên trong thì $S = I + B/2 - 1$.',
        },
        {
          type: 'p',
          text: 'Cạnh nối $(x_1, y_1)$ với $(x_2, y_2)$ chứa $\\gcd(\\lvert x_2 - x_1 \\rvert, \\lvert y_2 - y_1 \\rvert)$ điểm nguyên nếu không tính một đầu mút, với $\\gcd$ là ước chung lớn nhất. Vì vậy $B$ là tổng các ƯCLN đó trên mọi cạnh.',
        },
        {
          type: 'p',
          text: 'Ví dụ với hình vuông có các đỉnh $(0, 0)$, $(4, 0)$, $(4, 4)$, $(0, 4)$. Ta có $2S = 0 + 16 + 16 + 0 = 32$, nên $S = 16$. Mỗi cạnh góp 4 điểm nên $B = 4 + 4 + 4 + 4 = 16$. Suy ra $I = S - B/2 + 1 = 16 - 8 + 1 = 9$, đúng bằng lưới $3 \\times 3$ điểm bên trong.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Diện tích: cộng dồn `cross(P[i], P[(i + 1) % n])` vào một biến `long long`, rồi lấy trị tuyệt đối. Kết quả là $2S$, luôn là số nguyên.',
            'Điểm nguyên: $B$ là tổng $\\gcd(\\lvert \\Delta x \\rvert, \\lvert \\Delta y \\rvert)$ trên mọi cạnh, với $\\Delta x$, $\\Delta y$ là độ chênh hoành độ và tung độ giữa hai đầu cạnh. Sau đó $I = (2S - B + 2)/2$.',
            'Xét điểm $Q$ nằm trong, trên biên hay ngoài đa giác bằng cách bắn tia. Trước hết, nếu $Q$ nằm trên một cạnh nào đó thì trả lời TRÊN BIÊN.',
            'Bắn tia từ $Q$ sang phải. Xét mỗi cạnh $A B$ có đúng một đầu mút với tung độ lớn hơn $y_Q$, tức cạnh vắt qua đường ngang đi qua $Q$. Giao điểm của tia với cạnh nằm bên phải $Q$ hay không được xét bằng dấu của $\\overrightarrow{A B} \\times \\overrightarrow{A Q}$.',
            'Số lần cắt lẻ thì $Q$ ở TRONG, chẵn thì $Q$ ở NGOÀI.',
            'Cách khác là đếm **số vòng** (winding number). Đi một vòng theo biên. Cạnh đi lên qua tia mà $Q$ ở bên trái cạnh thì cộng 1, cạnh đi xuống qua tia mà $Q$ ở bên phải cạnh thì trừ 1. Số vòng khác 0 thì $Q$ ở trong. Với đa giác đơn, hai cách cho cùng kết quả.',
          ],
        },
        {
          type: 'table',
          headers: ['Cách', 'Đếm gì', 'Điểm mạnh'],
          rows: [
            ['Tia (chẵn lẻ)', 'Số cạnh bị tia cắt', 'Ngắn, dễ viết'],
            ['Số vòng (winding)', 'Số vòng biên quấn quanh $Q$, có dấu', 'Đúng cả khi biên tự cắt, nếu hiểu bên trong là phần bị biên quấn quanh'],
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
          text: 'Giữ $2S$ ở dạng số nguyên đến cuối (biến `twiceS` trong code mẫu): in `twiceS / 2`, rồi in thêm `.5` nếu `twiceS` lẻ, không chia bằng `double`. Điều kiện `(a.y > q.y) != (b.y > q.y)` là nửa mở, nên tự xử lý trường hợp tia đi qua đúng một đỉnh của đa giác.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Các đỉnh phải theo thứ tự quanh biên; nếu đề cho lộn xộn thì công thức diện tích Gauss cho kết quả sai. Quên kiểm tra điểm trên biên trước khi bắn tia thì điểm nằm trên cạnh có thể bị báo TRONG hoặc NGOÀI tùy trường hợp.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Diện tích Gauss, định lý Pick và điểm trong đa giác',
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
      explain: 'Phần diện tích và định lý Pick chạy trong $O(n)$, mỗi truy vấn điểm trong đa giác cũng $O(n)$. Mọi phép tính đều trên số nguyên `long long` nên không có sai số.',
    },
  ],
};

export default content;
