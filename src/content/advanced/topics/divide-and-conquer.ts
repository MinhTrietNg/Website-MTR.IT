import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'divide-and-conquer',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Chia để trị trên dãy dùng một khuôn mẫu cố định: **chia đôi** đoạn `[l, r]` tại `mid`, **giải đệ quy** hai nửa `[l, mid]` và `[mid+1, r]`, rồi **xử lý phần đi qua điểm giữa** — những đoạn con hoặc cặp `(i, j)` có `i` ở nửa trái và `j` ở nửa phải.',
        },
        {
          type: 'p',
          text: 'Mấu chốt: phần đi qua giữa thường dễ hơn bài gốc nhiều, vì nó luôn chứa hai phần tử `a[mid]` và `a[mid+1]`. Ví dụ tìm đoạn con có tổng lớn nhất của `[2, -5, 3, 4, -1, 2]`: nửa trái `[2, -5, 3]` cho 3, nửa phải `[4, -1, 2]` cho 5. Đoạn đi qua giữa = (hậu tố tốt nhất của nửa trái: 3) + (tiền tố tốt nhất của nửa phải: 4 + (-1) + 2 = 5) = **8**. Đáp án là max(3, 5, 8) = 8.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Nếu `l == r`: trả về kết quả cho một phần tử.',
            'Lấy `mid = (l + r) / 2`, gọi đệ quy cho `[l, mid]` và `[mid+1, r]`.',
            'Xử lý phần qua giữa: đi từ `mid` sang trái tính hậu tố tốt nhất, đi từ `mid+1` sang phải tính tiền tố tốt nhất, rồi ghép lại.',
            'Kết quả của đoạn = tốt nhất trong ba giá trị: nửa trái, nửa phải, qua giữa.',
          ],
        },
        {
          type: 'p',
          text: 'Nếu bước ghép tốn `O(len)` thì mỗi tầng đệ quy tốn tổng `O(n)`, có `log n` tầng, nên tổng là `O(n log n)`. Nếu bước ghép phải sắp xếp (`O(len log len)`) thì tổng là `O(n log² n)`.',
        },
        {
          type: 'table',
          headers: ['Bài toán', 'Phần qua giữa làm gì', 'Độ phức tạp'],
          rows: [
            ['Đoạn con tổng lớn nhất', 'Hậu tố tốt nhất trái + tiền tố tốt nhất phải', '`O(n log n)`'],
            ['Đếm cặp `i < j` có `a[i] > a[j]` (nghịch thế)', 'Hai nửa đã sắp xếp, dùng hai con trỏ khi trộn (merge sort)', '`O(n log n)`'],
            ['Đếm cặp `i < j` có `a[i] + a[j] <= K`', 'Sắp xếp hai nửa, hai con trỏ đếm cặp ghép được', '`O(n log² n)` hoặc `O(n log n)` nếu trộn'],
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
          title: 'Cách nghĩ nhanh',
          text: 'Hãy tự hỏi: "Nếu đã biết đáp án của hai nửa, đáp án của cả đoạn chỉ còn thiếu những gì đi qua `mid`?" Nếu phần thiếu đó tính được trong `O(len)` hoặc `O(len log len)`, chia để trị sẽ chạy tốt. Bài tập: tự cài đếm nghịch thế bằng merge sort.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Đoạn qua giữa phải chứa **cả** `a[mid]` và `a[mid+1]`, nên hậu tố và tiền tố phải khởi tạo bằng `-INF` chứ không phải 0 (dãy toàn số âm sẽ sai). Tổng có thể vượt `int`, hãy dùng `long long`. Đếm cặp thì nhớ không đếm trùng cặp nằm trọn trong một nửa.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đoạn con có tổng lớn nhất bằng chia để trị',
      source: `// Input: n, tiếp theo n số nguyên a[1..n] (|a[i]| <= 1e9)
// Output: tổng lớn nhất của một đoạn con khác rỗng
#include <bits/stdc++.h>
using namespace std;

const long long NEG = LLONG_MIN / 4;
int n;
vector<long long> a;

long long solve(int l, int r) {
    if (l == r) return a[l];
    int mid = (l + r) / 2;
    long long best = max(solve(l, mid), solve(mid + 1, r));

    // Phần đi qua giữa: hậu tố tốt nhất của nửa trái
    long long sum = 0, leftBest = NEG;
    for (int i = mid; i >= l; i--) {
        sum += a[i];
        leftBest = max(leftBest, sum);
    }
    // ... cộng tiền tố tốt nhất của nửa phải
    sum = 0;
    long long rightBest = NEG;
    for (int j = mid + 1; j <= r; j++) {
        sum += a[j];
        rightBest = max(rightBest, sum);
    }
    return max(best, leftBest + rightBest);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n;
    a.resize(n);
    for (auto &x : a) cin >> x;
    cout << solve(0, n - 1) << '\\n';
    return 0;
}
`,
      explain: 'Mỗi tầng đệ quy duyệt tổng cộng n phần tử, có log n tầng nên chạy `O(n log n)`, bộ nhớ `O(n)`. Chú ý khởi tạo `leftBest`, `rightBest` bằng giá trị rất âm để dãy toàn số âm vẫn đúng.',
    },
  ],
};

export default content;
