import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'event-sweep',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Cho $n$ đoạn $[l, r]$ với tọa độ tới $10^9$. Bài có thể hỏi điểm nào bị nhiều đoạn phủ nhất, tổng độ dài phần hợp của các đoạn, hay lúc đông nhất có bao nhiêu người cùng có mặt. Mảng hiệu cần mảng dài $10^9$ ô nên không dùng được.',
        },
        {
          type: 'p',
          text: 'Số đoạn đang phủ chỉ thay đổi tại các đầu mút. Vì vậy ta biến mỗi đoạn thành **hai sự kiện**: sự kiện vào tại $l$ làm biến đếm tăng 1, sự kiện ra tại $r$ làm biến đếm giảm 1. Sắp $2n$ sự kiện theo tọa độ rồi đi từ trái sang phải, giữ biến đếm $\\mathit{cnt}$.',
        },
        {
          type: 'p',
          text: 'Cách này chỉ tốn $O(n \\log n)$ cho bước sắp xếp, không phụ thuộc độ lớn tọa độ. Ở đây $\\log n$ là số bước chia đôi để đưa $n$ về 1, chỉ khoảng 18 khi $n = 2 \\cdot 10^5$.',
        },
        {
          type: 'p',
          text: 'Ví dụ có bốn đoạn $[1, 4]$, $[2, 6]$, $[4, 8]$, $[9, 10]$. Điểm 4 thuộc cả ba đoạn đầu, nên số đoạn phủ một điểm nhiều nhất là 3. Phần hợp gồm $[1, 8]$ và $[9, 10]$, dài $7 + 1 = 8$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Với mỗi đoạn $[l, r]$, thêm sự kiện vào tại $l$ và sự kiện ra tại $r$.',
            'Sắp xếp các sự kiện theo tọa độ. **Sự kiện cùng tọa độ thì phá hòa theo quy ước của đề**, xem bảng thứ hai bên dưới.',
            'Duyệt lần lượt từng sự kiện. Trước khi xử lý sự kiện tại tọa độ $x$, nếu $\\mathit{cnt} > 0$ thì cộng $x - \\mathit{prev}$ vào độ dài hợp. Sau đó gán `prev = x`.',
            'Gặp sự kiện vào thì chạy `cnt++` và `best = max(best, cnt)`. Gặp sự kiện ra thì chạy `cnt--`.',
          ],
        },
        {
          type: 'table',
          headers: ['Sự kiện', 'Thêm vào hợp', '$\\mathit{cnt}$ sau', '$\\mathit{best}$'],
          rows: [
            ['(1, vào)', '0', '1', '1'],
            ['(2, vào)', '+1 (từ 1 đến 2)', '2', '2'],
            ['(4, vào)', '+2 (từ 2 đến 4)', '3', '3'],
            ['(4, ra)', '+0', '2', '3'],
            ['(6, ra)', '+2', '1', '3'],
            ['(8, ra)', '+2', '0', '3'],
            ['(9, vào)', '0 (vì $\\mathit{cnt} = 0$)', '1', '3'],
            ['(10, ra)', '+1', '0', '3'],
          ],
        },
        {
          type: 'table',
          headers: ['Loại đoạn', 'Cùng tọa độ thì xử lý', 'Lý do'],
          rows: [
            ['Đoạn đóng $[l, r]$, chạm đầu mút là có chung điểm', 'Vào trước, ra sau', '$[1, 4]$ và $[4, 8]$ cùng chứa điểm 4'],
            ['Nửa mở $[l, r)$, người rời đi lúc $r$', 'Ra trước, vào sau', 'Người rời lúc 4 không gặp người đến lúc 4'],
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
          text: 'Mã hóa sự kiện thành `pair` gồm tọa độ $x$ và loại $t$, với $t = 0$ là vào, $t = 1$ là ra. Khi đó `sort` tự xếp sự kiện vào trước sự kiện ra ở cùng tọa độ. Nếu đề dùng đoạn nửa mở thì đổi lại, cho $t = 0$ là ra. Tổng độ dài có thể tới $2 \\cdot 10^9$ nên dùng `long long`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Phá hòa sai thứ tự làm đáp án lệch 1 ở các test có đầu mút trùng nhau, và ví dụ trong đề thường không bắt được lỗi này. Khi tọa độ nhỏ, tới khoảng $10^6$, mảng hiệu đơn giản hơn. Quét trên mặt phẳng thuộc chuyên đề Hình học.',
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
        'Sắp xếp $2n$ sự kiện tốn $O(n \\log n)$, lần quét chỉ tốn $O(n)$, không phụ thuộc độ lớn tọa độ. Cần để ý thứ tự phá hòa trong `sort`: nếu đề dùng đoạn nửa mở thì đổi mã loại sự kiện.',
    },
  ],
};

export default content;
