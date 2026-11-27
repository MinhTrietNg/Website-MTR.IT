import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'sweep-line',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Ở bài toán một chiều, ta đã quen biến mỗi đoạn [l, r] thành hai **sự kiện** "mở tại l" và "đóng tại r", sắp xếp rồi duyệt. **Đường quét** mang ý tưởng đó lên mặt phẳng: tưởng tượng một đường thẳng đứng trượt từ trái sang phải. Ta chỉ dừng lại ở các tọa độ x có sự kiện, và tại mỗi lúc chỉ cần quan tâm các đối tượng **đang cắt đường quét**, lưu trong một cấu trúc dữ liệu (set, BIT, segment tree).',
        },
        {
          type: 'p',
          text: 'Ví dụ đếm giao điểm giữa đoạn ngang và đoạn dọc. Đoạn ngang y = 1 từ x = 0 tới 4, đoạn ngang y = 3 từ x = 1 tới 5; đoạn dọc x = 2 từ y = 0 tới 4, x = 4 từ y = 2 tới 5, x = 6 từ y = 0 tới 6. Khi đường quét ở x = 2, cả hai đoạn ngang đang "mở" ở y = 1 và y = 3, đều thuộc [0, 4]: 2 giao điểm. Ở x = 4, đang mở y = 1 và y = 3, chỉ y = 3 thuộc [2, 5]: thêm 1. Ở x = 6 không còn đoạn ngang nào. Tổng 3.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Nén tọa độ y của các đoạn ngang. Tạo sự kiện: (x1, MỞ, y), (x2, ĐÓNG, y) cho mỗi đoạn ngang; (x, HỎI, y1, y2) cho mỗi đoạn dọc.',
            'Sắp xếp theo x; cùng x thì thứ tự MỞ trước HỎI trước ĐÓNG, để giao điểm tại đúng đầu mút vẫn được đếm.',
            'MỞ: `bit.add(y, +1)`. ĐÓNG: `bit.add(y, -1)`. HỎI: cộng vào đáp án số đoạn ngang đang mở có y trong [y1, y2] = `bit.sum(y2) - bit.sum(y1 - 1)`.',
            'Tổng O(n log n) và đáp án có thể tới n^2/4 nên dùng `long long`.',
          ],
        },
        {
          type: 'table',
          headers: ['Bài toán', 'Sự kiện', 'Cấu trúc trên đường quét', 'Độ phức tạp'],
          rows: [
            ['Cặp điểm gần nhất', 'Từng điểm theo x tăng', '`set` các điểm có x cách đường quét dưới d, sắp theo y; chỉ xét điểm có y trong [y-d, y+d]', 'O(n log n)'],
            ['Giao đoạn ngang - dọc', 'Mở/đóng đoạn ngang, hỏi đoạn dọc', 'BIT đếm đoạn ngang đang mở theo y', 'O(n log n)'],
            ['Diện tích hợp hình chữ nhật', 'Cạnh trái +1, cạnh phải -1 trên khoảng [y1, y2)', 'Segment tree lưu số lần phủ và độ dài phần y bị phủ', 'O(n log n)'],
          ],
        },
        {
          type: 'p',
          text: 'Với diện tích hợp: giữa hai sự kiện liên tiếp x_i và x_(i+1), phần bị phủ là một dải có bề rộng `x_(i+1) - x_i` và chiều cao bằng tổng độ dài y đang bị phủ (đọc ở gốc segment tree). Mỗi nút lưu `cnt` (số hình phủ trọn nút) và `len`: nếu `cnt > 0` thì `len` là cả đoạn, ngược lại là tổng hai con. Không cần đẩy lười vì +1 và -1 luôn đi theo cặp trên cùng khoảng.',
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
          text: 'Trước khi code, viết rõ ba thứ: sự kiện là gì, thứ tự khi trùng tọa độ, cấu trúc dữ liệu lưu gì. Gần như mọi bài quét đều chỉ khác nhau ở ba câu trả lời này.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Sai thứ tự sự kiện cùng x là lỗi phổ biến nhất: đóng trước khi hỏi sẽ bỏ sót giao điểm ở đầu mút. Với diện tích hợp, segment tree quản lý các **khoảng** [y_k, y_(k+1)) giữa hai tọa độ nén liên tiếp, không phải các điểm; nhầm chỗ này sẽ cộng thừa hoặc thiếu một khoảng.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đếm giao điểm đoạn ngang - đoạn dọc bằng đường quét + BIT',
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
      explain: 'Sắp xếp và mỗi sự kiện một thao tác BIT nên tổng O(n log n). Đáp án dùng `long long` vì có thể tới cỡ n^2/4; thứ tự loại sự kiện 0 < 1 < 2 đảm bảo đếm cả giao tại đầu mút.',
    },
  ],
};

export default content;
