import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'convex-hull',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Bao lồi** của một tập điểm là đa giác lồi nhỏ nhất chứa hết các điểm. Đóng một chiếc đinh tại mỗi điểm rồi thả một sợi dây chun bao quanh: dây co lại và ôm sát các đinh ngoài cùng. Những đinh chạm dây là đỉnh của bao lồi.',
        },
        {
          type: 'p',
          text: 'Thuật toán **monotone chain** (Andrew) sắp xếp các điểm theo hoành độ $x$, hoành độ bằng nhau thì theo tung độ $y$. Đi từ trái sang phải để dựng nửa dưới của bao, rồi đi từ phải sang trái để dựng nửa trên. Trên đường đi, bao luôn phải rẽ trái. Nếu điểm mới làm ba điểm cuối rẽ phải hoặc thẳng hàng, tức tích có hướng không dương, thì bỏ điểm ở giữa.',
        },
        {
          type: 'p',
          text: 'Với ba điểm $A$, $B$, $C$, tích có hướng của $\\vec{u} = \\overrightarrow{A B}$ và $\\vec{v} = \\overrightarrow{A C}$ là $\\vec{u} \\times \\vec{v} = x_u y_v - x_v y_u$, với $(x_u, y_u)$ và $(x_v, y_v)$ là tọa độ của hai vector. Số này dương khi đi $A$, $B$, $C$ rẽ trái, âm khi rẽ phải và bằng 0 khi ba điểm thẳng hàng. Hàm `cross(a, b, c)` trong code tính đúng đại lượng này.',
        },
        {
          type: 'p',
          text: 'Ví dụ với sáu điểm $(0, 0)$, $(2, 0)$, $(4, 0)$, $(4, 4)$, $(0, 4)$, $(2, 2)$. Sau khi sắp xếp, thứ tự là $(0, 0)$, $(0, 4)$, $(2, 0)$, $(2, 2)$, $(4, 0)$, $(4, 4)$.',
        },
        {
          type: 'list',
          items: [
            'Nửa dưới: $(0, 4)$ bị bỏ khi gặp $(2, 0)$ vì rẽ phải. Gặp $(4, 0)$ thì bỏ $(2, 2)$ vì rẽ phải, rồi bỏ $(2, 0)$ vì thẳng hàng. Cuối cùng được $(0, 0)$, $(4, 0)$, $(4, 4)$.',
            'Nửa trên: đi ngược lại và thêm $(0, 4)$.',
          ],
        },
        {
          type: 'p',
          text: 'Bao lồi có 4 đỉnh, diện tích 16, chu vi 16. Điểm $(2, 2)$ nằm bên trong nên bị loại.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Gọi mảng điểm đầu vào là `p[0..n-1]`. Sắp xếp `p` theo cặp $(x, y)$ và xóa điểm trùng bằng `unique`. Nếu còn ít hơn 3 điểm thì xử lý riêng.',
            'Mảng `h` vừa là ngăn xếp khi dựng vừa là kết quả, `k` là số điểm đang có trong `h`. Nửa dưới: duyệt $i$ tăng dần. Khi ngăn xếp còn ít nhất 2 điểm và `cross(h[k - 2], h[k - 1], p[i]) <= 0` thì bỏ đỉnh cuối; sau đó đẩy `p[i]` vào.',
            'Nửa trên: duyệt $i$ giảm dần với cùng điều kiện, nhưng không bỏ các đỉnh của nửa dưới đã dựng (biến `lo` trong code mẫu).',
            'Bỏ điểm cuối vì nó trùng điểm đầu. Kết quả là $m$ đỉnh $h[0], h[1], \\dots, h[m-1]$ xếp ngược chiều kim đồng hồ, mỗi đỉnh là một điểm của `p`, dùng ngay được công thức diện tích Gauss (shoelace) để tính diện tích.',
            'Muốn giữ các điểm thẳng hàng trên cạnh thì đổi `<= 0` thành `< 0`, và cẩn thận với trường hợp mọi điểm thẳng hàng.',
          ],
        },
        {
          type: 'p',
          text: 'Bước sắp xếp tốn $O(n \\log n)$; $\\log n$ tính theo cơ số 2 nên chỉ khoảng 17 khi $n = 10^5$, vì $2^{17} \\approx 1{,}3 \\cdot 10^5$. Sau khi có bao lồi, hai bài toán sau thường đi kèm:',
        },
        {
          type: 'list',
          items: [
            '**Điểm trong đa giác lồi**: dùng các đỉnh $h[0], h[1], \\dots, h[m-1]$ của bao, lấy $h[0]$ làm gốc. Các tia từ $h[0]$ tới những đỉnh còn lại chia đa giác thành các tam giác hình quạt. Với điểm cần kiểm tra $Q$, tìm kiếm nhị phân ra tam giác có ba đỉnh $h[0]$, $h[i]$, $h[i+1]$ chứa hướng của $Q$, rồi kiểm tra $Q$ có nằm bên trái cạnh từ $h[i]$ tới $h[i+1]$ không. Mỗi truy vấn tốn $O(\\log m)$.',
            '**Cặp điểm xa nhất** (rotating calipers): xét lần lượt từng cạnh từ $h[i]$ tới $h[i+1]$ của bao (chỉ số lấy theo modulo $m$). Con trỏ $j$ tiến lên khi tam giác $h[i]$, $h[i+1]$, $h[j+1]$ còn có diện tích lớn hơn tam giác $h[i]$, $h[i+1]$, $h[j]$. Con trỏ $j$ chỉ đi một vòng, nên tổng là $O(m)$.',
          ],
        },
        {
          type: 'table',
          headers: ['Việc', 'Độ phức tạp', 'Ghi chú'],
          rows: [
            ['Dựng bao lồi', '$O(n \\log n)$', 'Phần tốn nhất là bước sắp xếp'],
            ['Chu vi, diện tích bao', '$O(m)$', '$m$ là số đỉnh của bao'],
            ['Điểm trong đa giác lồi', '$O(\\log m)$ mỗi truy vấn', 'Tìm kiếm nhị phân theo góc quanh $h[0]$'],
            ['Cặp điểm xa nhất', '$O(m)$', 'Hai con trỏ chạy quanh bao'],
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
          text: 'Cặp điểm xa nhất luôn là hai đỉnh của bao lồi, nên dựng bao trước rồi mới tìm. So sánh bình phương khoảng cách, là số nguyên, để không mất độ chính xác.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên xóa điểm trùng, hoặc quên các trường hợp $n = 1$, $n = 2$ và mọi điểm thẳng hàng, sẽ làm vòng lặp calipers chạy mãi hoặc truy cập ngoài mảng. Dấu `<= 0` hay `< 0` quyết định có giữ điểm thẳng hàng hay không, nên đọc kỹ đề yêu cầu gì.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Monotone chain kèm chu vi, diện tích và cặp điểm xa nhất',
      source: `// Input: n, sau đó n điểm nguyên (có thể trùng nhau), |x|, |y| <= 1e9
// cross và dist2 tới 8e18, vẫn dưới giới hạn ~9.2e18 của long long
// Output: số đỉnh bao lồi, chu vi, diện tích, bình phương khoảng cách xa nhất
#include <bits/stdc++.h>
using namespace std;

struct Point {
    long long x, y;
    Point operator-(const Point& o) const { return {x - o.x, y - o.y}; }
    bool operator<(const Point& o) const { return x < o.x || (x == o.x && y < o.y); }
    bool operator==(const Point& o) const { return x == o.x && y == o.y; }
};
long long cross(Point u, Point v) { return u.x * v.y - u.y * v.x; }
long long cross(Point a, Point b, Point c) { return cross(b - a, c - a); }
long long dist2(Point a, Point b) { Point d = a - b; return d.x * d.x + d.y * d.y; }

vector<Point> convexHull(vector<Point> p) {
    sort(p.begin(), p.end());
    p.erase(unique(p.begin(), p.end()), p.end());
    int n = p.size();
    if (n < 3) return p;
    vector<Point> h(2 * n);
    int k = 0;
    for (int i = 0; i < n; i++) {                       // nửa dưới
        while (k >= 2 && cross(h[k - 2], h[k - 1], p[i]) <= 0) k--;
        h[k++] = p[i];
    }
    for (int i = n - 2, lo = k + 1; i >= 0; i--) {      // nửa trên
        while (k >= lo && cross(h[k - 2], h[k - 1], p[i]) <= 0) k--;
        h[k++] = p[i];
    }
    h.resize(k - 1);                                    // bỏ điểm đầu bị lặp lại
    return h;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<Point> p(n);
    for (auto& pt : p) cin >> pt.x >> pt.y;
    vector<Point> h = convexHull(p);
    int m = h.size();

    long double per = 0;
    long long twiceS = 0;
    for (int i = 0; i < m; i++) {
        per += sqrtl((long double)dist2(h[i], h[(i + 1) % m]));
        twiceS += cross(h[i], h[(i + 1) % m]);
    }
    if (m == 2) per /= 2;  // hai điểm: "chu vi" chỉ là một đoạn đi hai lần

    long long best = 0;                                 // rotating calipers
    if (m == 2) best = dist2(h[0], h[1]);
    for (int i = 0, j = 1; m >= 3 && i < m; i++) {
        int ni = (i + 1) % m;
        while (cross(h[i], h[ni], h[(j + 1) % m]) > cross(h[i], h[ni], h[j])) j = (j + 1) % m;
        best = max({best, dist2(h[i], h[j]), dist2(h[ni], h[j])});
    }
    cout << m << " " << fixed << setprecision(6) << per << " "
         << twiceS / 2 << (twiceS % 2 ? ".5" : "") << " " << best << "\\n";
    return 0;
}
`,
      explain: 'Dựng bao tốn $O(n \\log n)$ do sắp xếp, calipers tốn $O(m)$ với $m$ là số đỉnh của bao (biến `m` trong code, còn `h` là mảng chứa các đỉnh). Điều kiện `<= 0` loại cả điểm thẳng hàng trên cạnh. Mọi phép so sánh dùng `long long` nên không có sai số làm tròn. Với $|x|, |y| \\le 10^9$, `cross` và `dist2` đạt tới khoảng $8 \\cdot 10^{18}$, sát giới hạn $\\approx 9{,}2 \\cdot 10^{18}$ của `long long`; tọa độ lớn hơn thì phải tính các tích này bằng `__int128`. Phần điểm trong đa giác lồi chỉ được mô tả ở lý thuyết, chương trình này chưa cài.',
    },
  ],
};

export default content;
