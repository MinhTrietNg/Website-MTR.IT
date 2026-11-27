import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'event-sweep',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Cho `n` đoạn `[l, r]` với tọa độ tới `10^9`. Cần biết: điểm nào bị phủ bởi nhiều đoạn nhất, tổng độ dài phần hợp các đoạn, hay lúc đông nhất có bao nhiêu người cùng có mặt. Mảng hiệu cần mảng dài `10^9` nên không dùng được.',
        },
        {
          type: 'p',
          text: 'Nhận xét: số đoạn đang phủ chỉ thay đổi tại các đầu mút. Vì vậy biến mỗi đoạn thành **hai sự kiện**: "vào" tại `l` (cộng 1) và "ra" tại `r` (trừ 1). Sắp `2n` sự kiện theo tọa độ rồi đi từ trái sang phải, giữ biến đếm `cnt`. Chỉ tốn `O(n log n)`, không phụ thuộc độ lớn tọa độ.',
        },
        {
          type: 'p',
          text: 'Ví dụ: `[1, 4]`, `[2, 6]`, `[4, 8]`, `[9, 10]`. Điểm `4` thuộc cả ba đoạn đầu nên đáp án phủ nhiều nhất là **3**; phần hợp là `[1, 8]` và `[9, 10]`, dài `7 + 1 = 8`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Với mỗi đoạn, thêm sự kiện `(l, vào)` và `(r, ra)`.',
            'Sắp xếp theo tọa độ; **cùng tọa độ thì phá hòa theo quy ước của đề** (xem bảng dưới).',
            'Duyệt lần lượt. Trước khi xử lý sự kiện tại `x`: nếu `cnt > 0` thì cộng `x - prev` vào độ dài hợp. Gán `prev = x`.',
            'Sự kiện vào thì `cnt++` và cập nhật `best = max(best, cnt)`; sự kiện ra thì `cnt--`.',
          ],
        },
        {
          type: 'table',
          headers: ['Sự kiện', 'Thêm vào hợp', 'cnt sau', 'best'],
          rows: [
            ['(1, vào)', '0', '1', '1'],
            ['(2, vào)', '+1 (từ 1 tới 2)', '2', '2'],
            ['(4, vào)', '+2 (từ 2 tới 4)', '3', '3'],
            ['(4, ra)', '+0', '2', '3'],
            ['(6, ra)', '+2', '1', '3'],
            ['(8, ra)', '+2', '0', '3'],
            ['(9, vào)', '0 (cnt = 0)', '1', '3'],
            ['(10, ra)', '+1', '0', '3'],
          ],
        },
        {
          type: 'table',
          headers: ['Loại đoạn', 'Cùng tọa độ thì xử lý', 'Lý do'],
          rows: [
            ['Đóng `[l, r]`: chạm đầu mút là có chung điểm', 'Vào trước, ra sau', '`[1, 4]` và `[4, 8]` cùng chứa điểm 4'],
            ['Nửa mở `[l, r)`: người rời đi lúc `r`', 'Ra trước, vào sau', 'Người rời lúc 4 không gặp người đến lúc 4'],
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
          title: 'Mẹo cài đặt',
          text: 'Mã hóa sự kiện thành `pair(x, t)` với `t = 0` là vào, `t = 1` là ra; `sort` sẵn cho thứ tự "vào trước". Đổi thành `t = 0` là ra nếu đề dùng đoạn nửa mở. Tổng độ dài có thể tới `2·10^9` nên dùng `long long`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Phá hòa sai thứ tự làm đáp án lệch 1 ở các test có đầu mút trùng nhau, và ví dụ trong đề thường không bắt được lỗi này. Khi tọa độ nhỏ (tới khoảng `10^6`) thì mảng hiệu đơn giản hơn; quét trên mặt phẳng thuộc chuyên đề Hình học.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Quét sự kiện: điểm phủ nhiều nhất và độ dài hợp các đoạn',
      source: `// Input: n, tiếp theo n dòng "l r" (0 <= l <= r <= 1e9, đoạn đóng [l, r])
// Output: số đoạn nhiều nhất cùng chứa một điểm, và tổng độ dài hợp các đoạn
#include <bits/stdc++.h>
using namespace std;
typedef long long ll;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<pair<ll, int>> ev; // (tọa độ, loại): 0 = vào, 1 = ra
    ev.reserve(2 * n);
    for (int i = 0; i < n; i++) {
        ll l, r;
        cin >> l >> r;
        ev.push_back({l, 0});
        ev.push_back({r, 1});
    }
    // cùng tọa độ thì loại 0 (vào) đứng trước: đoạn chạm nhau vẫn tính là chồng lên
    sort(ev.begin(), ev.end());

    int cnt = 0, best = 0;
    ll unionLen = 0, prev = 0;
    for (auto [x, t] : ev) {
        if (cnt > 0) unionLen += x - prev; // khoảng [prev, x] đang được phủ
        prev = x;
        if (t == 0) {
            cnt++;
            best = max(best, cnt);
        } else {
            cnt--;
        }
    }
    cout << best << "\\n" << unionLen << "\\n";
    return 0;
}
`,
      explain:
        'Sắp xếp `2n` sự kiện tốn `O(n log n)`, lần quét chỉ `O(n)`, không phụ thuộc độ lớn tọa độ. Điểm mấu chốt là thứ tự phá hòa trong `sort`: đổi mã loại sự kiện nếu đề dùng đoạn nửa mở.',
    },
  ],
};

export default content;
