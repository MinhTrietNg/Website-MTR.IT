import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'monotonic-queue',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán: cho dãy `n` số và số `k`. Với mỗi cửa sổ gồm `k` số liên tiếp, tìm số nhỏ nhất. Duyệt lại từng cửa sổ tốn `O(n·k)`. Hàng đợi hai đầu đơn điệu làm trong `O(n)`.',
        },
        {
          type: 'p',
          text: 'Hình dung đội tuyển chọn người giỏi nhất trong `k` năm gần đây. Một bạn mới vào, giỏi hơn bạn A cũ hơn, thì A **không bao giờ** còn là người giỏi nhất nữa: A vừa kém hơn vừa rời đội sớm hơn. Vậy loại A ngay.',
        },
        {
          type: 'p',
          text: 'Ví dụ `a = 1 3 -1 -3 5 3 6 7`, `k = 3`. Min các cửa sổ là `-1 -3 -3 -3 3 3`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Dùng `deque` lưu **chỉ số**, giá trị tương ứng tăng dần từ đầu tới cuối. Đầu deque luôn là min của cửa sổ.',
            'Thêm `i`: trong khi cuối deque có `a[cuối] >= a[i]` thì bỏ cuối (nó bị `a[i]` "đè"). Rồi đẩy `i` vào cuối.',
            'Nếu chỉ số ở đầu `<= i - k` thì nó đã ra khỏi cửa sổ, bỏ đầu.',
            'Khi `i >= k - 1`, đáp án cửa sổ kết thúc tại `i` là `a[đầu]`. Mỗi chỉ số vào ra một lần nên tổng `O(n)`.',
          ],
        },
        {
          type: 'table',
          headers: ['i', 'a[i]', 'Deque (giá trị)', 'Min cửa sổ'],
          rows: [
            ['0', '1', '1', '—'],
            ['1', '3', '1 3', '—'],
            ['2', '-1', '-1 (bỏ 3 và 1 ở cuối)', '-1'],
            ['3', '-3', '-3 (bỏ -1)', '-3'],
            ['4', '5', '-3 5', '-3'],
            ['5', '3', '-3 3 (bỏ 5)', '-3'],
            ['6', '6', '3 6 (đầu -3 ở chỉ số 3 hết hạn)', '3'],
            ['7', '7', '3 6 7', '3'],
          ],
        },
        {
          type: 'p',
          text: 'Muốn max thì đảo dấu so sánh: giữ deque có giá trị giảm dần. Cùng ý tưởng này sau này dùng để tối ưu quy hoạch động dạng `dp[i] = min(dp[j]) + c` với `j` nằm trong một đoạn trượt.',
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
          text: 'Luôn lưu **chỉ số** trong deque để biết phần tử nào đã ra khỏi cửa sổ. Có thể tự cài deque bằng mảng với hai biến `l`, `r` cho nhanh.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Kiểm tra deque khác rỗng trước khi xem `front()` hay `back()`. Điều kiện hết hạn là `front() <= i - k`, viết lệch một đơn vị sẽ sai cửa sổ. Chỉ in đáp án khi `i >= k - 1`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Min và max của mọi cửa sổ độ dài k',
      source: `// Input: n k, rồi n số nguyên a[0..n-1] (1 <= k <= n <= 1e6)
// Output: dòng 1 là min, dòng 2 là max của từng cửa sổ độ dài k
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, k;
    cin >> n >> k;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;
    deque<int> mn, mx;                       // lưu chỉ số
    vector<long long> resMin, resMax;
    for (int i = 0; i < n; i++) {
        // mn: giá trị tăng dần, bỏ cuối nếu không nhỏ hơn a[i]
        while (!mn.empty() && a[mn.back()] >= a[i]) mn.pop_back();
        mn.push_back(i);
        // mx: giá trị giảm dần
        while (!mx.empty() && a[mx.back()] <= a[i]) mx.pop_back();
        mx.push_back(i);
        // bỏ chỉ số đã ra khỏi cửa sổ [i-k+1, i]
        if (mn.front() <= i - k) mn.pop_front();
        if (mx.front() <= i - k) mx.pop_front();
        if (i >= k - 1) {
            resMin.push_back(a[mn.front()]);
            resMax.push_back(a[mx.front()]);
        }
    }
    for (size_t j = 0; j < resMin.size(); j++)
        cout << resMin[j] << (j + 1 == resMin.size() ? "\\n" : " ");
    for (size_t j = 0; j < resMax.size(); j++)
        cout << resMax[j] << (j + 1 == resMax.size() ? "\\n" : " ");
    return 0;
}
`,
      explain:
        'Mỗi chỉ số vào và ra mỗi deque nhiều nhất một lần nên tổng `O(n)` thời gian, `O(n)` bộ nhớ. Mỗi bước chỉ có thể hết hạn đúng một chỉ số nên một lệnh `if` là đủ.',
    },
  ],
};

export default content;
