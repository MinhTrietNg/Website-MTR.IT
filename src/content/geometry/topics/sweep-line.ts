import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'sweep-line',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Ở bài toán một chiều, ta đã quen biến mỗi đoạn $[l, r]$ thành hai sự kiện: mở tại $l$ và đóng tại $r$. Sau đó ta sắp xếp các sự kiện rồi duyệt. **Đường quét** đưa cách làm đó lên mặt phẳng, với một đường thẳng đứng trượt từ trái sang phải.',
        },
        {
          type: 'p',
          text: 'Đường quét chỉ dừng ở các hoành độ $x$ có sự kiện. Tại mỗi lúc, ta chỉ quan tâm các đối tượng đang cắt đường quét và lưu chúng trong một cấu trúc dữ liệu như `set`, BIT hay segment tree.',
        },
        {
          type: 'p',
          text: 'Ví dụ: đếm giao điểm giữa các đoạn ngang và các đoạn dọc sau.',
        },
        {
          type: 'list',
          items: [
            'Đoạn ngang: $y = 1$ với $x$ từ 0 tới 4; $y = 3$ với $x$ từ 1 tới 5.',
            'Đoạn dọc: $x = 2$ với $y$ từ 0 tới 4; $x = 4$ với $y$ từ 2 tới 5; $x = 6$ với $y$ từ 0 tới 6.',
          ],
        },
        {
          type: 'p',
          text: 'Khi đường quét ở $x = 2$, hai đoạn ngang $y = 1$ và $y = 3$ đang mở và đều thuộc $[0, 4]$, nên có 2 giao điểm. Ở $x = 4$, hai đoạn ngang vẫn đang mở nhưng chỉ $y = 3$ thuộc $[2, 5]$, nên thêm 1. Ở $x = 6$ không còn đoạn ngang nào mở. Tổng cộng có 3 giao điểm.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Nén tung độ $y$ của các đoạn ngang. Mỗi đoạn ngang ở tung độ $y$, chạy từ $x_1$ tới $x_2$, cho hai sự kiện: MỞ tại $x_1$ và ĐÓNG tại $x_2$. Mỗi đoạn dọc ở hoành độ $x$, chạy từ $y_1$ tới $y_2$, cho một sự kiện HỎI tại $x$ với khoảng $[y_1, y_2]$.',
            'Sắp xếp sự kiện theo $x$. Cùng $x$ thì xếp MỞ trước, HỎI sau, ĐÓNG cuối cùng, để giao điểm nằm đúng ở đầu mút vẫn được đếm.',
            'Gặp MỞ thì gọi `bit.add(y, +1)`, gặp ĐÓNG thì gọi `bit.add(y, -1)`. Gặp HỎI thì cộng vào đáp án số đoạn ngang đang mở có tung độ trong $[y_1, y_2]$, tính bằng `bit.sum(y2) - bit.sum(y1 - 1)`. Đáp án có thể tới $n^2/4$ nên phải dùng `long long`.',
          ],
        },
        {
          type: 'p',
          text: 'Sắp xếp sự kiện và các lần gọi BIT đều tốn $O(n \\log n)$, nên đó cũng là tổng thời gian. Mỗi lần gọi BIT chỉ đi qua khoảng $\\log n$ ô, gần bằng số chữ số của $n$ ở hệ nhị phân.',
        },
        {
          type: 'table',
          headers: ['Bài toán', 'Sự kiện', 'Cấu trúc trên đường quét', 'Độ phức tạp'],
          rows: [
            ['Cặp điểm gần nhất', 'Từng điểm theo $x$ tăng dần', 'Một `set` chứa các điểm cách đường quét dưới $d$ theo $x$, sắp theo $y$, với $d$ là khoảng cách nhỏ nhất hiện có; chỉ xét điểm có tung độ trong $[y - d, y + d]$', '$O(n \\log n)$'],
            ['Giao đoạn ngang và dọc', 'Mở, đóng ở đoạn ngang; hỏi ở đoạn dọc', 'BIT đếm số đoạn ngang đang mở theo $y$', '$O(n \\log n)$'],
            ['Diện tích hợp các hình chữ nhật', 'Cạnh trái cộng 1, cạnh phải trừ 1 trên khoảng $[y_1, y_2)$', 'Segment tree lưu số lần phủ và độ dài phần trục $y$ bị phủ', '$O(n \\log n)$'],
          ],
        },
        {
          type: 'p',
          text: 'Với bài diện tích hợp, xét hai sự kiện liên tiếp có hoành độ $x_i$ và $x_{i+1}$. Phần bị phủ giữa chúng là một dải rộng $x_{i+1} - x_i$, cao bằng tổng độ dài phần trục $y$ đang bị phủ. Tổng độ dài này đọc ở gốc segment tree.',
        },
        {
          type: 'p',
          text: 'Mỗi nút lưu hai giá trị: `cnt` là số hình chữ nhật phủ trọn đoạn của nút, `len` là độ dài phần bị phủ. Nếu `cnt > 0` thì `len` bằng độ dài cả đoạn, ngược lại `len` bằng tổng `len` của hai con. Không cần đẩy lười, vì mỗi lần cộng 1 luôn có một lần trừ 1 trên đúng khoảng đó.',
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
          text: 'Trước khi code, viết rõ ba thứ: sự kiện là gì, thứ tự khi trùng tọa độ, cấu trúc dữ liệu lưu gì. Các bài đường quét thường chỉ khác nhau ở ba câu trả lời này.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Lỗi hay gặp nhất là sai thứ tự các sự kiện cùng $x$: đóng trước khi hỏi sẽ bỏ sót giao điểm ở đầu mút. Với diện tích hợp, segment tree quản lý các khoảng $[y_k, y_{k+1})$ giữa hai tung độ nén liên tiếp, không phải các điểm. Nhầm chỗ này thì sẽ cộng thừa hoặc thiếu một khoảng.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đếm giao điểm đoạn ngang và đoạn dọc bằng đường quét và BIT',
      source: `// Input: n, sau đó n dòng x1 y1 x2 y2; mỗi đoạn hoặc ngang (y1 = y2) hoặc dọc (x1 = x2)
// Output: số cặp (đoạn ngang, đoạn dọc) có điểm chung
#include <bits/stdc++.h>
using namespace std;

int m;
vector<int> bit;
void add(int i, int v) { for (i++; i <= m; i += i & -i) bit[i] += v; }
int sum(int i) { int s = 0; for (i++; i > 0; i -= i & -i) s += bit[i]; return s; } // vị trí 0..i

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    // sự kiện: (x, loại, a, b); loại 0 = mở, 1 = hỏi, 2 = đóng
    vector<array<long long, 4>> ev;
    vector<long long> ys;
    for (int i = 0; i < n; i++) {
        long long x1, y1, x2, y2;
        cin >> x1 >> y1 >> x2 >> y2;
        if (y1 == y2) {                          // đoạn ngang
            if (x1 > x2) swap(x1, x2);
            ev.push_back({x1, 0, y1, 0});
            ev.push_back({x2, 2, y1, 0});
            ys.push_back(y1);
        } else {                                 // đoạn dọc
            if (y1 > y2) swap(y1, y2);
            ev.push_back({x1, 1, y1, y2});
        }
    }
    sort(ys.begin(), ys.end());
    ys.erase(unique(ys.begin(), ys.end()), ys.end());
    m = ys.size();
    bit.assign(m + 1, 0);
    sort(ev.begin(), ev.end());                  // cùng x: mở < hỏi < đóng

    long long ans = 0;
    for (auto& e : ev) {
        if (e[1] == 1) {
            // các y nén nằm trong [e[2], e[3]] có chỉ số [lo, hi]
            int lo = lower_bound(ys.begin(), ys.end(), e[2]) - ys.begin();
            int hi = upper_bound(ys.begin(), ys.end(), e[3]) - ys.begin() - 1;
            if (lo <= hi) ans += sum(hi) - sum(lo - 1);
        } else {
            int k = lower_bound(ys.begin(), ys.end(), e[2]) - ys.begin();
            add(k, e[1] == 0 ? 1 : -1);
        }
    }
    cout << ans << "\\n";
    return 0;
}
`,
      explain: 'Sắp xếp tốn $O(n \\log n)$, mỗi sự kiện thêm một lần cập nhật hoặc truy vấn BIT tốn $O(\\log n)$, nên tổng là $O(n \\log n)$. Đáp án dùng `long long` vì có thể tới khoảng $n^2/4$. Mã loại sự kiện 0 (mở), 1 (hỏi), 2 (đóng) làm `sort` xếp đúng thứ tự, nên giao điểm ở đầu mút vẫn được đếm.',
    },
  ],
};

export default content;
