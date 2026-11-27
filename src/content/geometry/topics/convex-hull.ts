import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'convex-hull',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Bao lồi** của một tập điểm là đa giác lồi nhỏ nhất chứa hết các điểm. Hình dung đóng đinh tại mỗi điểm rồi thả một sợi dây chun bao quanh: dây co lại, ôm sát các đinh ngoài cùng. Những đinh chạm dây là đỉnh bao lồi.',
        },
        {
          type: 'p',
          text: '**Monotone chain (Andrew):** sắp xếp điểm theo x rồi y. Đi từ trái sang phải dựng **nửa dưới**, rồi đi từ phải sang trái dựng **nửa trên**. Khi đi, bao luôn phải rẽ trái; nếu thêm điểm mới làm ba điểm cuối rẽ phải hoặc thẳng hàng (`cross <= 0`) thì bỏ điểm giữa đi.',
        },
        {
          type: 'p',
          text: 'Ví dụ: (0,0), (2,0), (4,0), (4,4), (0,4), (2,2). Sau khi sắp xếp: (0,0), (0,4), (2,0), (2,2), (4,0), (4,4). Nửa dưới: (0,4) bị bỏ khi gặp (2,0) vì rẽ phải; gặp (4,0) thì bỏ (2,2) (rẽ phải) rồi bỏ (2,0) (thẳng hàng); cuối cùng được (0,0), (4,0), (4,4). Nửa trên đi ngược lại thêm (0,4). Bao lồi có 4 đỉnh, diện tích 16, chu vi 16; điểm (2,2) nằm trong nên bị loại.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Sắp xếp điểm theo (x, y) và xóa điểm trùng bằng `unique`. Nếu còn ít hơn 3 điểm thì xử lý riêng.',
            'Nửa dưới: duyệt i tăng dần; trong khi có ít nhất 2 điểm trên ngăn xếp và `cross(h[k-1]-h[k-2], p[i]-h[k-2]) <= 0` thì bỏ đỉnh cuối; rồi đẩy `p[i]`.',
            'Nửa trên: duyệt i giảm dần với cùng điều kiện, nhưng không được bỏ xuống dưới phần nửa dưới đã dựng.',
            'Bỏ điểm cuối (trùng điểm đầu). Kết quả là các đỉnh theo chiều ngược kim đồng hồ, có thể dùng ngay shoelace để tính diện tích.',
            'Muốn **giữ** các điểm thẳng hàng trên cạnh thì đổi `<= 0` thành `< 0` (cẩn thận trường hợp mọi điểm thẳng hàng).',
            '**Điểm trong đa giác lồi O(log n):** lấy đỉnh P0 làm gốc, các tia P0P1, ..., P0P(n-1) chia đa giác thành hình quạt tam giác. Chặt nhị phân tìm tam giác P0 P(i) P(i+1) chứa hướng của Q, rồi kiểm tra Q nằm bên trái cạnh P(i)P(i+1).',
            '**Cặp điểm xa nhất (rotating calipers):** với mỗi cạnh (i, i+1), đẩy con trỏ j tiến lên khi diện tích tam giác (i, i+1, j+1) còn lớn hơn (i, i+1, j). j chỉ đi một vòng nên tổng O(n).',
          ],
        },
        {
          type: 'table',
          headers: ['Việc', 'Độ phức tạp', 'Ghi chú'],
          rows: [
            ['Dựng bao lồi', 'O(n log n)', 'Chi phí chính là sắp xếp'],
            ['Chu vi, diện tích bao', 'O(h)', 'h là số đỉnh bao'],
            ['Điểm trong đa giác lồi', 'O(log h) mỗi truy vấn', 'Chặt nhị phân theo góc từ P0'],
            ['Cặp điểm xa nhất', 'O(h)', 'Hai con trỏ quanh bao'],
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
          text: 'Cặp điểm xa nhất luôn là hai đỉnh của bao lồi, nên dựng bao trước rồi mới tìm. So sánh khoảng cách bằng bình phương (số nguyên) để không mất chính xác.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên xóa điểm trùng hoặc quên trường hợp n = 1, n = 2, mọi điểm thẳng hàng sẽ làm vòng lặp calipers chạy mãi hoặc truy cập ngoài mảng. Dấu `<= 0` hay `< 0` quyết định có giữ điểm thẳng hàng hay không: đọc kỹ đề yêu cầu gì.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Monotone chain + chu vi, diện tích, cặp điểm xa nhất',
      source: `// Input: n, sau đó n điểm nguyên (có thể trùng nhau)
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
    for (auto& q : p) cin >> q.x >> q.y;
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
      explain: 'Dựng bao O(n log n) do sắp xếp, calipers O(h). Điều kiện `<= 0` loại cả điểm thẳng hàng trên cạnh; mọi phép so sánh dùng `long long` nên không có sai số.',
    },
  ],
};

export default content;
