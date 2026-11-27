import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'binary-search-answer',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Nhiều bài hỏi giá trị lớn nhất hoặc nhỏ nhất là bao nhiêu để vẫn làm được một việc nào đó. Ta không tìm thẳng đáp án mà đoán một giá trị $x$, rồi hỏi với $x$ thì có làm được không. Câu hỏi đó được viết thành **hàm kiểm tra** `check(x)`.',
        },
        {
          type: 'p',
          text: 'Hàm `check` phải **đơn điệu**, tức các giá trị làm được nằm liền về một phía. Ví dụ, xét $x$ tăng dần thì kết quả của `check` là đúng, đúng, đúng, đúng, sai, sai, sai. Khi đó ta chặt nhị phân để tìm chỗ đổi từ đúng sang sai, giống tìm kiếm nhị phân trên mảng.',
        },
        {
          type: 'p',
          text: 'Ví dụ bài cưa gỗ: có 4 cây cao 20, 15, 10, 17 và cần lấy ít nhất $M = 7$ mét gỗ. Đặt lưỡi cưa ở độ cao $H$, mỗi cây cao hơn $H$ cho phần gỗ nằm trên lưỡi cưa. Cần tìm $H$ lớn nhất.',
        },
        {
          type: 'p',
          text: 'Với $H = 15$, ta thu được $5 + 0 + 0 + 2 = 7$ mét, vừa đủ. Với $H = 16$, ta chỉ thu được $4 + 0 + 0 + 1 = 5$ mét, bị thiếu. Đáp án là 15.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Viết hàm `check(x)` và kiểm tra tính đơn điệu: nếu $x$ làm được thì mọi giá trị dễ hơn $x$ cũng làm được. Trong bài cưa gỗ, giá trị dễ hơn là độ cao thấp hơn.',
            'Chọn đoạn $[\\mathit{lo}, \\mathit{hi}]$ chắc chắn chứa đáp án. Với bài cưa gỗ, lấy $\\mathit{lo} = 0$ và $\\mathit{hi}$ bằng chiều cao của cây cao nhất.',
            'Lặp khi $\\mathit{lo} < \\mathit{hi}$: lấy `mid = lo + (hi - lo + 1) / 2`. Nếu `check(mid)` đúng thì gán `lo = mid`, sai thì gán `hi = mid - 1`. Khi vòng lặp dừng, $\\mathit{lo}$ là đáp án lớn nhất.',
          ],
        },
        {
          type: 'p',
          text: 'Bảng dưới chạy tay bài cưa gỗ với $M = 7$, tìm độ cao lớn nhất.',
        },
        {
          type: 'table',
          headers: ['Lượt', '$\\mathit{lo}$', '$\\mathit{hi}$', '$\\mathit{mid}$', 'Gỗ thu được', '`check(mid)`'],
          rows: [
            ['1', '0', '20', '10', '$10 + 5 + 0 + 7 = 22$', 'Đúng: `lo = 10`'],
            ['2', '10', '20', '15', '$5 + 0 + 0 + 2 = 7$', 'Đúng: `lo = 15`'],
            ['3', '15', '20', '18', '$2 + 0 + 0 + 0 = 2$', 'Sai: `hi = 17`'],
            ['4', '15', '17', '16', '$4 + 0 + 0 + 1 = 5$', 'Sai: `hi = 15`'],
            ['Dừng', '15', '15', '—', '—', 'Đáp án 15'],
          ],
        },
        {
          type: 'p',
          text: 'Tìm đáp án nhỏ nhất thì làm ngược lại: lấy `mid = lo + (hi - lo) / 2`, đúng thì gán `hi = mid`, sai thì gán `lo = mid + 1`. Khi đáp án là số thực, không dừng theo điều kiện $\\mathit{lo} < \\mathit{hi}$ mà lặp cố định khoảng 100 lần, mỗi lần gán `lo = mid` hoặc `hi = mid`.',
        },
        {
          type: 'p',
          text: 'Một bài dạng min-max: chia mảng thành $k$ đoạn liên tiếp sao cho tổng lớn nhất của một đoạn là nhỏ nhất. Ta chặt nhị phân theo giá trị $S$ của tổng đó. Hàm `check(S)` cắt đoạn tham lam mỗi khi tổng vượt quá $S$, rồi kiểm tra số đoạn có không quá $k$ hay không. Dạng max-min làm tương tự theo chiều ngược lại.',
        },
        {
          type: 'p',
          text: 'Mỗi lần chặt, khoảng đáp án giảm một nửa, nên số lần gọi `check` khoảng $\\log R$, với $R$ là độ rộng khoảng đáp án. Độ phức tạp chung là $O(T \\log R)$, với $T$ là chi phí một lần gọi `check`.',
        },
        {
          type: 'callout',
          tone: 'info',
          title: 'Mở rộng: tìm kiếm tam phân',
          text: 'Hàm $f(x)$ gọi là **lồi** khi nó đi xuống rồi đi lên. Muốn tìm điểm thấp nhất của hàm lồi, dùng tìm kiếm tam phân. Lấy hai điểm $m_1 < m_2$ trong khoảng đang xét. Nếu $f(m_1) < f(m_2)$ thì bỏ phần bên phải $m_2$, ngược lại bỏ phần bên trái $m_1$.',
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
          text: 'Đề thường có cụm "lớn nhất sao cho", "nhỏ nhất để" hoặc "tối thiểu hóa giá trị lớn nhất". Ngoài ra, kiểm tra một đáp án phải dễ hơn nhiều so với tìm ra nó. Viết `check` thành hàm riêng để dễ thử tay.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Dùng `mid = (lo + hi) / 2` cùng với `lo = mid` sẽ **lặp vô hạn** khi $\\mathit{hi} = \\mathit{lo} + 1$, nên phải làm tròn lên. Tổng trong `check` dễ tràn `int`, hãy dùng `long long`. Chọn $\\mathit{hi}$ quá nhỏ sẽ bỏ sót đáp án.',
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
        'Độ phức tạp là $O(n \\log A)$, với $A$ là chiều cao của cây cao nhất. Vì tìm giá trị lớn nhất và gán `lo = mid`, nên `mid` phải làm tròn lên, nếu không vòng lặp không dừng.',
    },
  ],
};

export default content;
