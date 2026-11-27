import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'prefix-sums',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán: cho mảng `a` có `n` số và rất nhiều câu hỏi "tổng các số từ vị trí `l` đến `r` là bao nhiêu?". Cộng lại từng lần mất `O(n)` mỗi câu, quá chậm khi có `10^5` câu hỏi.',
        },
        {
          type: 'p',
          text: 'Cách làm: tính trước `pre[i] = a[1] + a[2] + ... + a[i]`, với `pre[0] = 0`. Khi đó **tổng đoạn `[l, r]` = `pre[r] - pre[l-1]`**, chỉ một phép trừ.',
        },
        {
          type: 'p',
          text: 'Ví dụ: `a = [3, 1, 4, 1, 5]` thì `pre = [0, 3, 4, 8, 9, 14]`. Tổng đoạn `[2, 4]` là `pre[4] - pre[1] = 9 - 3 = 6`, đúng bằng `1 + 4 + 1`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Gán `pre[0] = 0`, rồi với `i` từ 1 đến `n`: `pre[i] = pre[i-1] + a[i]`. Mất `O(n)`.',
            'Mỗi câu hỏi `[l, r]`: trả lời `pre[r] - pre[l-1]` trong `O(1)`.',
            'Đếm số đoạn có tổng bằng `k`: đoạn `(i, j]` có tổng `k` khi `pre[j] - pre[i] = k`. Duyệt `j` từ trái sang, cộng vào đáp án số lần giá trị `pre[j] - k` đã xuất hiện (lưu trong `map`), rồi ghi nhận `pre[j]`.',
            'Cộng dồn 2D: `P[i][j] = a[i][j] + P[i-1][j] + P[i][j-1] - P[i-1][j-1]`. Tổng hình chữ nhật `(x1, y1)`–`(x2, y2)` = `P[x2][y2] - P[x1-1][y2] - P[x2][y1-1] + P[x1-1][y1-1]`.',
          ],
        },
        {
          type: 'table',
          headers: ['Loại cộng dồn', 'Công thức dựng', 'Trả lời đoạn [l, r]'],
          rows: [
            ['Tổng', '`pre[i] = pre[i-1] + a[i]`', '`pre[r] - pre[l-1]`'],
            ['Đếm (số phần tử thoả điều kiện)', '`cnt[i] = cnt[i-1] + (a[i] thoả ? 1 : 0)`', '`cnt[r] - cnt[l-1]`'],
            ['XOR', '`px[i] = px[i-1] ^ a[i]`', '`px[r] ^ px[l-1]`'],
          ],
        },
        {
          type: 'p',
          text: 'Chạy tay đếm đoạn tổng `k = 3` với `a = [1, 2, 1, 2, 1]`: `pre = 0, 1, 3, 4, 6, 7`. Các cặp **giá trị** `pre` chênh nhau đúng 3 là (0 và 3), (1 và 4), (3 và 6), (4 và 7), ứng với các đoạn `[1, 2]`, `[2, 3]`, `[3, 4]`, `[4, 5]`, nên có **4 đoạn**.',
        },
      ],
    },
    {
      heading: 'Đọc mô phỏng',
      blocks: [
        {
          type: 'p',
          text: 'Tab Mô phỏng minh hoạ bản **hai chiều**: `P[i][j]` là tổng hình chữ nhật từ ô `(1, 1)` tới ô `(i, j)`, đúng như bản một chiều `pre[i]` là tổng từ ô 1 tới ô `i`. Muốn hiểu bản hai chiều, hãy chắc bản một chiều trước bằng ví dụ nhỏ dưới đây.',
        },
        {
          type: 'table',
          headers: ['i', '0', '1', '2', '3', '4', '5'],
          rows: [
            ['a[i]', '', '3', '1', '4', '1', '5'],
            ['pre[i]', '0', '3', '4', '8', '9', '14'],
          ],
        },
        {
          type: 'p',
          text: 'Tổng đoạn `[2, 4]` = `pre[4] - pre[1]` = 9 - 3 = 6 = 1 + 4 + 1. Bản hai chiều làm y hệt theo cả hàng và cột: `P[i][j] = a[i][j] + P[i-1][j] + P[i][j-1] - P[i-1][j-1]` (ô chung bị cộng hai lần nên trừ đi một lần), và truy vấn dùng bốn góc thay vì hai đầu mút.',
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
          text: 'Đánh chỉ số mảng từ 1 và để `pre[0] = 0`: công thức `pre[r] - pre[l-1]` đúng cả khi `l = 1`, không cần xét riêng. Khi đếm đoạn tổng `k`, nhớ đặt sẵn `cnt[0] = 1` (với `cnt` là `map` đếm số lần mỗi giá trị `pre` xuất hiện) cho tiền tố rỗng.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Tổng tiền tố dễ vượt `2 * 10^9`: luôn dùng `long long` cho `pre`. Cách dùng `map` đếm đoạn tổng `k` chạy đúng cả khi mảng có số âm, còn hai con trỏ thì không.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Trả lời nhiều câu hỏi tổng đoạn',
      source: `// Input: n q, dòng sau n số a[1..n], tiếp theo q dòng "l r"
// Output: mỗi câu hỏi in tổng a[l] + ... + a[r]
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<long long> pre(n + 1, 0); // pre[0] = 0
    for (int i = 1; i <= n; i++) {
        long long x;
        cin >> x;
        pre[i] = pre[i - 1] + x;
    }
    while (q--) {
        int l, r;
        cin >> l >> r;
        cout << pre[r] - pre[l - 1] << "\\n"; // O(1) mỗi câu
    }
    return 0;
}
`,
      explain: 'Tiền xử lý `O(n)`, mỗi câu hỏi `O(1)`, tổng `O(n + q)`. Dùng `long long` vì tổng có thể vượt giới hạn `int`.',
    },
    {
      title: 'Đếm số đoạn con có tổng bằng k',
      source: `// Input: n k, dòng sau n số nguyên (có thể âm)
// Output: số đoạn con liên tiếp có tổng đúng bằng k
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long k;
    cin >> n >> k;
    map<long long, long long> cnt;
    cnt[0] = 1; // tiền tố rỗng
    long long pre = 0, ans = 0;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        pre += x;
        // số tiền tố trước đó bằng pre - k = số đoạn kết thúc tại i có tổng k
        if (cnt.count(pre - k)) ans += cnt[pre - k];
        cnt[pre]++;
    }
    cout << ans << "\\n";
    return 0;
}
`,
      explain: 'Độ phức tạp `O(n log n)` do dùng `map`. Phải tra `pre - k` **trước** khi thêm `pre` hiện tại để không đếm đoạn rỗng.',
    },
  ],
};

export default content;
