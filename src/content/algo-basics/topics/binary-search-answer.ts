import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'binary-search-answer',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Nhiều bài hỏi "giá trị **lớn nhất** (hoặc **nhỏ nhất**) là bao nhiêu để vẫn làm được việc X". Thay vì tìm thẳng đáp án, ta **đoán** một giá trị `x` rồi hỏi: "với `x` thì làm được không?". Câu hỏi đó là **hàm kiểm tra** `check(x)`.',
        },
        {
          type: 'p',
          text: 'Mấu chốt: `check` phải **đơn điệu**. Nghĩa là các giá trị làm được nằm liền một phía, ví dụ: Đ Đ Đ Đ S S S. Khi đó ta chặt nhị phân để tìm chỗ đổi từ Đúng sang Sai, giống tìm kiếm nhị phân trên mảng.',
        },
        {
          type: 'p',
          text: 'Ví dụ (cưa gỗ): 4 cây cao `20 15 10 17`, cần lấy ít nhất `7` mét gỗ. Đặt lưỡi cưa ở độ cao `H`, mỗi cây cao hơn `H` cho phần dư. Tìm `H` lớn nhất. `H = 15` cho `5 + 0 + 0 + 2 = 7` (đủ), `H = 16` cho `4 + 0 + 0 + 1 = 5` (thiếu). Đáp án `15`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Viết `check(x)` và kiểm tra tính đơn điệu: nếu `x` làm được thì mọi giá trị "dễ hơn" `x` cũng làm được.',
            'Chọn khoảng `[lo, hi]` chắc chắn chứa đáp án. Ví dụ cưa gỗ: `lo = 0`, `hi = max(a)`.',
            'Lặp khi `lo < hi`: lấy `mid = lo + (hi - lo + 1) / 2`. Nếu `check(mid)` đúng thì `lo = mid`, sai thì `hi = mid - 1`. Kết thúc, `lo` là đáp án lớn nhất.',
            'Tìm đáp án **nhỏ nhất** thì đảo lại: `mid = lo + (hi - lo) / 2`; đúng thì `hi = mid`, sai thì `lo = mid + 1`.',
            'Đáp án **số thực**: không so `lo < hi` mà lặp cố định khoảng 100 lần, mỗi lần gán `lo = mid` hoặc `hi = mid`.',
          ],
        },
        {
          type: 'table',
          headers: ['Lượt', 'lo', 'hi', 'mid', 'Gỗ thu được', 'check'],
          rows: [
            ['1', '0', '20', '10', '10+5+0+7 = 22', 'Đúng → lo = 10'],
            ['2', '10', '20', '15', '5+0+0+2 = 7', 'Đúng → lo = 15'],
            ['3', '15', '20', '18', '2+0+0+0 = 2', 'Sai → hi = 17'],
            ['4', '15', '17', '16', '4+0+0+1 = 5', 'Sai → hi = 15'],
            ['Dừng', '15', '15', '', '', 'Đáp án 15'],
          ],
        },
        {
          type: 'p',
          text: 'Dạng **min-max**: "chia mảng thành `k` đoạn sao cho tổng đoạn lớn nhất là nhỏ nhất" — chặt giá trị `S`, `check(S)` là tham lam cắt đoạn mỗi khi tổng vượt `S` và đếm số đoạn `≤ k`. Dạng **max-min** làm tương tự theo chiều ngược lại. Độ phức tạp chung: `O(log(khoảng) × chi phí check)`.',
        },
        {
          type: 'callout',
          tone: 'info',
          title: 'Mở rộng: tìm kiếm tam phân',
          text: 'Nếu hàm `f(x)` **lồi** (đi xuống rồi đi lên), muốn tìm điểm thấp nhất thì dùng tìm kiếm tam phân: lấy hai điểm `m1 < m2`, nếu `f(m1) < f(m2)` thì bỏ phần bên phải `m2`, ngược lại bỏ phần bên trái `m1`.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Dấu hiệu nhận bài',
          text: 'Đề có cụm "lớn nhất sao cho", "nhỏ nhất để", "tối thiểu hóa giá trị lớn nhất" và việc **kiểm tra** một đáp án dễ hơn nhiều so với **tìm** nó. Viết `check` thành hàm riêng để dễ thử tay.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Dùng `mid = (lo + hi) / 2` kèm `lo = mid` sẽ **lặp vô hạn** khi `hi = lo + 1`; phải làm tròn lên. Tổng trong `check` dễ tràn `int`, dùng `long long`. Chọn `hi` quá nhỏ sẽ bỏ sót đáp án.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Cưa gỗ: độ cao lưỡi cưa lớn nhất vẫn đủ M mét gỗ',
      source: `// Input: n M, dòng sau n số a[i] là chiều cao các cây
// Output: độ cao H lớn nhất để tổng max(0, a[i] - H) >= M
#include <bits/stdc++.h>
using namespace std;

int n;
long long M;
vector<long long> a;

// Đặt cưa ở độ cao H có thu được ít nhất M mét gỗ không?
bool check(long long H) {
    long long total = 0;
    for (long long h : a)
        if (h > H) total += h - H; // long long vì tổng có thể rất lớn
    return total >= M;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> M;
    a.resize(n);
    for (auto &x : a) cin >> x;

    long long lo = 0, hi = *max_element(a.begin(), a.end());
    while (lo < hi) {
        long long mid = lo + (hi - lo + 1) / 2; // làm tròn lên vì gán lo = mid
        if (check(mid)) lo = mid;   // mid làm được, thử cao hơn
        else hi = mid - 1;          // mid không làm được, hạ xuống
    }
    cout << lo << "\\n";
    return 0;
}
`,
      explain:
        'Độ phức tạp `O(n log(max a))`. Vì tìm giá trị lớn nhất và gán `lo = mid` nên `mid` phải làm tròn lên, nếu không vòng lặp không dừng.',
    },
  ],
};

export default content;
