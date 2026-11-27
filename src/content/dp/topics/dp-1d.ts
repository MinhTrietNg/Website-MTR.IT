import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'dp-1d',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Quy hoạch động một chiều dùng một mảng `f[i]`. Mỗi ô chỉ phụ thuộc vào vài ô đứng trước nó. Bài này học ba dạng hay gặp nhất.',
        },
        {
          type: 'list',
          items: [
            '**Đổi tiền**: có các loại đồng xu (mỗi loại dùng bao nhiêu cũng được), cần gom đúng số tiền `S`. Hỏi số đồng xu ít nhất, hoặc số cách đổi.',
            '**Đoạn con tổng lớn nhất**: chọn một đoạn liên tiếp của dãy để tổng lớn nhất.',
            '**Chọn phần tử không kề nhau**: chọn một số phần tử, không được chọn hai phần tử đứng cạnh nhau, để tổng lớn nhất.',
          ],
        },
        {
          type: 'p',
          text: 'Ví dụ: đồng xu `{1, 3, 4}`, cần `S = 6`. Cách tham lam lấy đồng to nhất trước cho 4+1+1 (3 đồng). Nhưng 3+3 chỉ cần **2 đồng**. Tham lam sai, nên phải dùng quy hoạch động.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            '**Ít đồng nhất**: `g[s]` = số đồng ít nhất để gom `s`. `g[0] = 0`, còn lại bằng vô cùng. `g[s] = min(g[s - c] + 1)` với mọi đồng `c ≤ s`.',
            '**Đếm cách, không tính thứ tự** (3+1+1+1 và 1+3+1+1 là một cách): vòng ngoài duyệt **đồng xu**, vòng trong duyệt `s` tăng dần: `cnt[s] += cnt[s - c]`.',
            '**Đếm cách, có tính thứ tự** (3+1 khác 1+3): vòng ngoài duyệt **s**, vòng trong duyệt đồng xu: `ord[s] += ord[s - c]`.',
            '**Kadane**: `cur` = tổng lớn nhất của đoạn kết thúc tại `a[i]`: `cur = max(a[i], cur + a[i])`. Đáp án là `cur` lớn nhất từng gặp.',
            '**Không kề nhau**: `h[i] = max(h[i-1], h[i-2] + a[i])` (bỏ `a[i]`, hoặc lấy `a[i]` và bỏ `a[i-1]`).',
          ],
        },
        {
          type: 'table',
          headers: ['s', '0', '1', '2', '3', '4', '5', '6'],
          rows: [
            ['Ít đồng nhất `g[s]`', '0', '1', '2', '1', '1', '2', '2'],
            ['Không thứ tự `cnt[s]`', '1', '1', '1', '2', '3', '3', '4'],
            ['Có thứ tự `ord[s]`', '1', '1', '1', '2', '4', '6', '9'],
          ],
        },
        {
          type: 'p',
          text: 'Bảng trên chạy tay với đồng xu `{1, 3, 4}`. Với `S = 6`: ít nhất 2 đồng, 4 cách không tính thứ tự (1×6, 3+1+1+1, 3+3, 4+1+1), 9 cách có tính thứ tự. Kadane với dãy `-2 1 -3 4 -1 2 1 -5 4` cho 6 (đoạn `4 -1 2 1`). Dãy `2 7 9 3 1` chọn không kề nhau được 2+9+1 = 12.',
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
          text: 'Đọc kỹ đề: "số cách đổi" thường **không tính thứ tự** (đồng xu ở vòng ngoài). Đề "số cách bước", "số dãy" thì **có tính thứ tự** (tổng `s` ở vòng ngoài). Chỉ đổi chỗ hai vòng lặp là ra hai đáp án khác nhau.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Với "ít đồng nhất", vô cùng nên là một số lớn như `1e9`, và in `-1` khi `g[S]` vẫn là vô cùng. Số cách đếm rất lớn, nhớ lấy dư theo đề. Kadane: nếu dãy toàn số âm, đáp án là số âm lớn nhất, đừng khởi tạo đáp án bằng 0 (trừ khi đề cho chọn đoạn rỗng).',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đổi tiền: ít đồng nhất và hai kiểu đếm số cách',
      source: `// Input: n S, sau đó n mệnh giá đồng xu (mỗi loại dùng không giới hạn)
// Output: số đồng ít nhất (-1 nếu không đổi được), số cách không thứ tự, số cách có thứ tự (mod 1e9+7)
#include <bits/stdc++.h>
using namespace std;

const long long MOD = 1000000007;
const int INF = 1e9;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, S;
    cin >> n >> S;
    vector<int> c(n);
    for (int &x : c) cin >> x;

    // g[s] = số đồng ít nhất để gom đúng s
    vector<int> g(S + 1, INF);
    g[0] = 0;
    for (int s = 1; s <= S; s++)
        for (int x : c)
            if (x <= s && g[s - x] != INF)
                g[s] = min(g[s], g[s - x] + 1);

    // Không tính thứ tự: đồng xu ở vòng ngoài
    vector<long long> cnt(S + 1, 0);
    cnt[0] = 1;
    for (int x : c)
        for (int s = x; s <= S; s++)
            cnt[s] = (cnt[s] + cnt[s - x]) % MOD;

    // Có tính thứ tự: tổng s ở vòng ngoài
    vector<long long> ord(S + 1, 0);
    ord[0] = 1;
    for (int s = 1; s <= S; s++)
        for (int x : c)
            if (x <= s) ord[s] = (ord[s] + ord[s - x]) % MOD;

    cout << (g[S] == INF ? -1 : g[S]) << "\\n";
    cout << cnt[S] << "\\n" << ord[S] << "\\n";
    return 0;
}`,
      explain:
        'Cả ba bảng đều chạy O(n·S) thời gian, O(S) bộ nhớ. Điểm mấu chốt là thứ tự hai vòng lặp quyết định có tính thứ tự hay không.',
    },
    {
      title: 'Kadane và chọn phần tử không kề nhau',
      source: `// Input: n, sau đó n số nguyên a[1..n] (n >= 1)
// Output: tổng đoạn con lớn nhất; tổng lớn nhất khi chọn các phần tử không kề nhau
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;

    // Kadane: cur = tổng lớn nhất của đoạn kết thúc tại a[i]
    long long cur = a[0], best = a[0];
    for (int i = 1; i < n; i++) {
        cur = max(a[i], cur + a[i]);  // nối tiếp hoặc bắt đầu lại
        best = max(best, cur);
    }

    // Không kề nhau (được chọn rỗng, tổng 0): h2 = h[i-2], h1 = h[i-1]
    long long h2 = 0, h1 = 0;
    for (int i = 0; i < n; i++) {
        long long h = max(h1, h2 + a[i]);
        h2 = h1;
        h1 = h;
    }

    cout << best << "\\n" << h1 << "\\n";
    return 0;
}`,
      explain:
        'Cả hai đều O(n) thời gian và chỉ O(1) bộ nhớ phụ vì mỗi bước chỉ cần một hai giá trị trước đó. Dùng long long vì tổng có thể vượt int.',
    },
  ],
};

export default content;
