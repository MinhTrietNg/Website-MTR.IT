import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'lis',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Cho dãy `a`. Chọn ra một số phần tử, **giữ nguyên thứ tự** (không cần liền nhau), sao cho chúng tăng dần. Dãy con tăng dài nhất (Longest Increasing Subsequence, LIS) dài bao nhiêu?',
        },
        {
          type: 'p',
          text: 'Ví dụ `3 1 4 1 5 9 2 6`: một LIS là `1 4 5 9` (hoặc `1 4 5 6`), dài **4**.',
        },
        {
          type: 'p',
          text: 'Cách dễ nghĩ: `dp[i]` = độ dài LIS **kết thúc tại** `a[i]`. Phần tử đứng ngay trước `a[i]` trong dãy con là một `a[j]` nào đó với `j < i` và `a[j] < a[i]`. Cách nhanh hơn: giữ mảng `tails`, trong đó `tails[k]` là **phần tử cuối nhỏ nhất** của một dãy con tăng dài `k + 1`. Phần tử cuối càng nhỏ thì càng dễ nối thêm.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            '**O(n^2)**: `dp[i] = 1 + max(dp[j])` với `j < i`, `a[j] < a[i]` (nếu không có `j` thì `dp[i] = 1`). Đáp án là `max(dp[i])`.',
            '**O(n log n)**: với mỗi `x = a[i]`, tìm `pos = lower_bound(tails, x)`, tức vị trí đầu tiên có `tails[pos] >= x`. Nếu `pos` bằng độ dài `tails` thì thêm `x` vào cuối, ngược lại gán `tails[pos] = x`. Đáp án là độ dài `tails`.',
            '**Không giảm** (cho phép bằng nhau): thay `lower_bound` bằng `upper_bound` (O(n log n)), hoặc `a[j] <= a[i]` (O(n^2)).',
            '**Truy vết**: lưu `idx[k]` = chỉ số phần tử đang nằm ở `tails[k]`, và `par[i] = idx[pos - 1]`. Đi ngược theo `par` từ phần tử cuối của dãy dài nhất.',
          ],
        },
        {
          type: 'table',
          headers: ['x', 'Vị trí lower_bound', 'tails sau bước', 'dp[i] (bản O(n^2))'],
          rows: [
            ['3', '0 (thêm)', '3', '1'],
            ['1', '0 (thay 3)', '1', '1'],
            ['4', '1 (thêm)', '1 4', '2'],
            ['1', '0 (thay 1)', '1 4', '1'],
            ['5', '2 (thêm)', '1 4 5', '3'],
            ['9', '3 (thêm)', '1 4 5 9', '4'],
            ['2', '1 (thay 4)', '1 2 5 9', '2'],
            ['6', '3 (thay 9)', '1 2 5 6', '4'],
          ],
        },
        {
          type: 'p',
          text: 'Chú ý: `tails` cuối cùng là `1 2 5 6` nhưng đây **không** phải một dãy con (2 đứng sau 5 trong `a`). Chỉ độ dài là đúng; muốn in dãy phải truy vết bằng `par`, ra `1 4 5 6`.',
        },
        {
          type: 'p',
          text: '**Ứng dụng xếp hộp, xếp cặp**: mỗi vật có hai số `(a, b)`, cần chuỗi dài nhất mà cả `a` và `b` đều tăng. Sắp xếp theo `a` tăng; khi `a` bằng nhau thì xếp `b` **giảm**; rồi tìm LIS trên dãy `b`. Xếp `b` giảm để hai vật cùng `a` không thể cùng vào dãy.',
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
          text: '`n ≤ 5000` dùng bản O(n^2) cho dễ đúng. `n` tới `10^5` hoặc `10^6` thì bắt buộc dùng `tails` + `lower_bound`. Tăng chặt dùng `lower_bound`, không giảm dùng `upper_bound`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'In thẳng mảng `tails` làm đáp án dãy con là sai. Nhầm `lower_bound` với `upper_bound` khi dãy có phần tử bằng nhau sẽ ra sai độ dài. Bài xếp cặp quên xếp `b` giảm khi `a` bằng nhau thì đếm dư.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'LIS O(n log n) có truy vết',
      source: `// Input: n, sau đó n số nguyên a[0..n-1]
// Output: độ dài LIS (tăng chặt); một dãy con tăng dài nhất
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;

    vector<long long> tails;   // tails[k]: phần tử cuối nhỏ nhất của dãy dài k+1
    vector<int> idx;           // idx[k]: chỉ số của tails[k] trong a
    vector<int> par(n, -1);    // par[i]: phần tử đứng trước a[i] trong dãy con
    for (int i = 0; i < n; i++) {
        // tăng chặt: lower_bound; không giảm: đổi thành upper_bound
        int pos = lower_bound(tails.begin(), tails.end(), a[i]) - tails.begin();
        if (pos > 0) par[i] = idx[pos - 1];
        if (pos == (int)tails.size()) {
            tails.push_back(a[i]);
            idx.push_back(i);
        } else {
            tails[pos] = a[i];
            idx[pos] = i;
        }
    }

    int len = tails.size();
    vector<long long> seq;
    for (int i = idx[len - 1]; i != -1; i = par[i]) seq.push_back(a[i]);
    reverse(seq.begin(), seq.end());

    cout << len << "\\n";
    for (long long x : seq) cout << x << ' ';
    cout << "\\n";
    return 0;
}`,
      explain:
        'O(n log n) thời gian, O(n) bộ nhớ. Mảng tails chỉ cho độ dài; dãy con thật phải lấy theo par, và cần n ≥ 1.',
    },
  ],
};

export default content;
