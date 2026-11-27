import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'dp-divide-conquer-opt',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài mẫu: chia dãy `n` số không âm thành đúng `k` đoạn liên tiếp, chi phí mỗi đoạn là **bình phương tổng** của nó, cần tổng chi phí nhỏ nhất. Công thức: `dp[g][i] = min(dp[g-1][j] + cost(j+1, i))` với `j < i`. Tính thẳng mất `O(k·n²)`.',
        },
        {
          type: 'p',
          text: 'Gọi `opt[g][i]` là `j` tốt nhất (lấy `j` nhỏ nhất nếu hoà). Với nhiều hàm chi phí (ví dụ thoả **bất đẳng thức tứ giác** `cost(a,c) + cost(b,d) ≤ cost(a,d) + cost(b,c)` với `a ≤ b ≤ c ≤ d`), ta có `opt[g][i] ≤ opt[g][i+1]`: điểm cắt cuối **không lùi** khi `i` tăng. Vậy tính `i = mid` trước, rồi nửa trái chỉ cần xét `j ≤ opt[mid]`, nửa phải chỉ xét `j ≥ opt[mid]`.',
        },
        {
          type: 'p',
          text: 'Ví dụ `a = [1, 2, 3, 4]`, `k = 2`: các cách cắt cho `1 + 81 = 82`, `9 + 49 = 58`, `36 + 16 = 52`. Đáp án là **52** (cắt thành `[1, 2, 3] [4]`).',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Khởi tạo `prev[0] = 0`, `prev[i] = INF` với `i > 0` (dùng 0 nhóm). Dùng tổng tiền tố để `cost(l, r)` là `O(1)`.',
            'Với mỗi `g = 1..k`, gọi `solve(1, n, 0, n-1)` để điền `cur[1..n]`.',
            '`solve(l, r, optl, optr)`: lấy `mid = (l+r)/2`, duyệt `j` từ `optl` tới `min(mid-1, optr)`, chọn `j` tốt nhất làm `best`, gán `cur[mid]`.',
            'Đệ quy `solve(l, mid-1, optl, best)` và `solve(mid+1, r, best, optr)`. Mỗi tầng đệ quy duyệt tổng `O(n)` giá trị `j`, có `log n` tầng.',
            'Gán `prev = cur` rồi sang nhóm tiếp theo. Đáp án là `prev[n]`.',
          ],
        },
        {
          type: 'table',
          headers: ['Kỹ thuật', 'Dạng công thức', 'Điều kiện', 'Từ → Còn'],
          rows: [
            ['Chia để trị', '`dp[g][i] = min dp[g-1][j] + cost(j+1, i)`', '`opt[g][i] ≤ opt[g][i+1]`', '`O(k·n²)` → `O(k·n log n)`'],
            ['Knuth', '`dp[l][r] = min dp[l][m] + dp[m+1][r] + w(l, r)`', '`opt[l][r-1] ≤ opt[l][r] ≤ opt[l+1][r]`', '`O(n³)` → `O(n²)`'],
            ['Aliens (WQS)', 'Bắt buộc dùng đúng `k` nhóm', 'Đáp án là hàm **lồi** theo `k`', 'Bỏ chiều `k`, thêm `log` lần tìm kiếm nhị phân'],
          ],
        },
        {
          type: 'p',
          text: '**Knuth** (giới thiệu): khi duyệt QHĐ đoạn theo độ dài tăng dần, `m` chỉ cần chạy trong `[opt[l][r-1], opt[l+1][r]]`; tổng số lần duyệt rút về `O(n²)`. **Aliens trick** (giới thiệu): phạt mỗi nhóm thêm `λ`, giải QHĐ một chiều không giới hạn số nhóm, đếm số nhóm dùng; tìm kiếm nhị phân `λ` để số nhóm bằng `k`, đáp án là kết quả trừ `λ·k`.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Kiểm tra nhanh',
          text: 'Không chắc `opt` đơn điệu? Viết bản `O(k·n²)` in ra `opt` trên vài bộ ngẫu nhiên nhỏ, xem có tăng dần không, rồi so đáp án hai bản. Chi phí kiểu bình phương tổng, số cặp bằng nhau trong đoạn thường thoả điều kiện.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Khoảng duyệt `j` phải cắt ở `min(mid-1, optr)` để đoạn cuối không rỗng. Giá trị `INF` phải đủ lớn nhưng `INF + cost` không tràn `long long`. Khi hoà nên lấy `j` nhỏ nhất (dùng dấu `<`) cho nhất quán.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Chia dãy thành k đoạn, chi phí bình phương tổng',
      source: `// Input: n k (1 <= k <= n <= 1e5), rồi n số a[i] (0 <= a[i] <= 1000)
// Output: tổng nhỏ nhất của (tổng đoạn)^2 khi chia dãy thành đúng k đoạn liên tiếp
#include <bits/stdc++.h>
using namespace std;

const long long INF = LLONG_MAX / 2;
int n, k;
vector<long long> pre, prv, cur;

long long cost(int l, int r) { // chi phí đoạn a[l..r]
    long long s = pre[r] - pre[l - 1];
    return s * s;
}

// tính cur[l..r], biết điểm cắt tối ưu nằm trong [optl, optr]
void solve(int l, int r, int optl, int optr) {
    if (l > r) return;
    int mid = (l + r) / 2, best = optl;
    long long bestVal = INF;
    for (int j = optl; j <= min(mid - 1, optr); j++) {
        if (prv[j] >= INF) continue;
        long long v = prv[j] + cost(j + 1, mid);
        if (v < bestVal) { bestVal = v; best = j; }
    }
    cur[mid] = bestVal;
    solve(l, mid - 1, optl, best);  // nửa trái: opt không vượt best
    solve(mid + 1, r, best, optr);  // nửa phải: opt không nhỏ hơn best
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> k;
    pre.assign(n + 1, 0);
    for (int i = 1; i <= n; i++) {
        long long x;
        cin >> x;
        pre[i] = pre[i - 1] + x;
    }
    prv.assign(n + 1, INF);
    cur.assign(n + 1, INF);
    prv[0] = 0; // 0 nhóm chỉ phủ được tiền tố rỗng
    for (int g = 1; g <= k; g++) {
        cur.assign(n + 1, INF);
        solve(1, n, 0, n - 1);
        prv = cur;
    }
    cout << prv[n] << "\\n";
    return 0;
}
`,
      explain:
        'Mỗi nhóm tốn `O(n log n)` nên tổng `O(k·n log n)`, bộ nhớ `O(n)` nhờ chỉ giữ hai hàng. Tính đúng dựa trên tính đơn điệu của `opt`, thoả với chi phí bình phương tổng khi các số không âm.',
    },
  ],
};

export default content;
