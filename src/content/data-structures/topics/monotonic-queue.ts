import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'monotonic-queue',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán: cho dãy $n$ số và số $k$. Với mỗi cửa sổ gồm $k$ số liên tiếp, tìm số nhỏ nhất. Duyệt lại từng cửa sổ tốn $O(n k)$. Hàng đợi hai đầu đơn điệu làm được trong $O(n)$.',
        },
        {
          type: 'p',
          text: 'Deque chỉ giữ những chỉ số còn có thể là số nhỏ nhất của một cửa sổ sau này. Nếu $j < i$ và $a[j] \\ge a[i]$ thì $a[j]$ không bao giờ còn là số nhỏ nhất, vì nó không nhỏ hơn $a[i]$ mà lại rời cửa sổ sớm hơn. Vì vậy loại $j$ ngay khi $i$ vào. Đội tuyển chọn người giỏi nhất trong $k$ năm gần đây cũng vậy: ai kém hơn một người mới vào thì không bao giờ còn được chọn.',
        },
        {
          type: 'p',
          text: 'Ví dụ $a = (1, 3, -1, -3, 5, 3, 6, 7)$ và $k = 3$. Số nhỏ nhất của các cửa sổ lần lượt là $-1, -3, -3, -3, 3, 3$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Dùng `deque` lưu chỉ số, sao cho giá trị tương ứng tăng dần từ đầu tới cuối. Khi đó đầu deque luôn là số nhỏ nhất của cửa sổ.',
            'Thêm $i$: trong khi cuối deque là chỉ số $j$ có $a[j] \\ge a[i]$ thì bỏ $j$, vì $j$ không còn được chọn sau khi $i$ vào. Sau đó đẩy $i$ vào cuối.',
            'Nếu chỉ số $j$ ở đầu deque có $j \\le i - k$ thì nó đã ra khỏi cửa sổ, nên bỏ đầu.',
            'Khi $i \\ge k - 1$, đáp án của cửa sổ kết thúc tại $i$ là $a[j]$ với $j$ ở đầu deque. Mỗi chỉ số vào và ra deque nhiều nhất một lần, nên tổng thời gian là $O(n)$.',
          ],
        },
        {
          type: 'table',
          headers: ['$i$', '$a[i]$', 'Deque (giá trị)', 'Min cửa sổ'],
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
          text: 'Muốn tìm max thì đảo chiều so sánh, giữ deque có giá trị giảm dần. Ý tưởng này sau này dùng để tối ưu quy hoạch động dạng $\\mathit{dp}[i] = \\min(\\mathit{dp}[j]) + c$, với $j$ chạy trong một đoạn trượt.',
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
          text: 'Luôn lưu chỉ số trong deque để biết phần tử nào đã ra khỏi cửa sổ. Có thể tự cài deque bằng mảng với hai chỉ số $l$, $r$ để chạy nhanh hơn.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Kiểm tra deque khác rỗng trước khi gọi `front()` hay `back()`. Điều kiện hết hạn là `front() <= i - k`; viết lệch một đơn vị sẽ sai cửa sổ. Chỉ in đáp án khi `i >= k - 1`.',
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
        'Mỗi chỉ số vào và ra mỗi deque nhiều nhất một lần, nên tổng thời gian là $O(n)$ và bộ nhớ là $O(n)$. Mỗi bước có nhiều nhất một chỉ số hết hạn, nên một lệnh `if` là đủ.',
    },
  ],
};

export default content;
