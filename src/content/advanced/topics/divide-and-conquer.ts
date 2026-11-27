import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'divide-and-conquer',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Chia để trị trên dãy đi theo một khuôn cố định. Chia đoạn $[l, r]$ làm đôi tại $\\mathit{mid}$, giải đệ quy hai nửa $[l, \\mathit{mid}]$ và $[\\mathit{mid} + 1, r]$. Sau đó xử lý **phần đi qua điểm giữa**, tức những đoạn con hoặc cặp $(i, j)$ có $i$ ở nửa trái và $j$ ở nửa phải.',
        },
        {
          type: 'p',
          text: 'Phần đi qua giữa thường dễ hơn bài gốc nhiều, vì mọi đoạn loại này đều chứa cả $a[\\mathit{mid}]$ và $a[\\mathit{mid} + 1]$. Ví dụ, tìm đoạn con có tổng lớn nhất của dãy $[2, -5, 3, 4, -1, 2]$. Nửa trái $[2, -5, 3]$ cho 3, nửa phải $[4, -1, 2]$ cho 5.',
        },
        {
          type: 'p',
          text: 'Đoạn đi qua giữa ghép hậu tố tốt nhất của nửa trái (tổng 3) với tiền tố tốt nhất của nửa phải ($4 + (-1) + 2 = 5$), được $3 + 5 = 8$. Đáp án là $\\max(3, 5, 8) = 8$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Nếu đoạn chỉ có một phần tử ($l = r$), trả về kết quả cho phần tử đó.',
            'Lấy `mid = (l + r) / 2`, gọi đệ quy cho $[l, \\mathit{mid}]$ và $[\\mathit{mid} + 1, r]$.',
            'Xử lý phần qua giữa: đi từ $\\mathit{mid}$ sang trái tính hậu tố tốt nhất, đi từ $\\mathit{mid} + 1$ sang phải tính tiền tố tốt nhất, rồi ghép lại.',
            'Kết quả của đoạn là giá trị tốt nhất trong ba giá trị của nửa trái, nửa phải và phần qua giữa.',
          ],
        },
        {
          type: 'p',
          text: 'Nếu bước ghép tốn $O(\\mathit{len})$, với $\\mathit{len}$ là độ dài đoạn, thì mỗi tầng đệ quy tốn tổng cộng $O(n)$. Số tầng là $\\log n$ (cơ số 2), tức số lần chia đôi $n$ cho tới khi còn 1. Vì vậy tổng là $O(n \\log n)$. Nếu bước ghép phải sắp xếp, tốn $O(\\mathit{len} \\log \\mathit{len})$, thì tổng là $O(n \\log^2 n)$, với $\\log^2 n = (\\log n)^2$.',
        },
        {
          type: 'table',
          headers: ['Bài toán', 'Phần qua giữa làm gì', 'Độ phức tạp'],
          rows: [
            ['Đoạn con tổng lớn nhất', 'Ghép hậu tố tốt nhất bên trái với tiền tố tốt nhất bên phải', '$O(n \\log n)$'],
            ['Đếm cặp $i < j$ có $a[i] > a[j]$ (nghịch thế)', 'Hai nửa đã sắp xếp, dùng hai con trỏ khi trộn như merge sort', '$O(n \\log n)$'],
            ['Đếm cặp $i < j$ có $a[i] + a[j] \\le K$', 'Sắp xếp hai nửa, dùng hai con trỏ đếm cặp ghép được', '$O(n \\log^2 n)$, hoặc $O(n \\log n)$ nếu trộn'],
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
          text: 'Tự hỏi: "Đã biết đáp án của hai nửa thì đáp án cả đoạn còn thiếu gì?" Phần còn thiếu luôn là các đoạn hay cặp đi qua $\\mathit{mid}$. Nếu phần đó tính được trong $O(\\mathit{len})$ hoặc $O(\\mathit{len} \\log \\mathit{len})$ thì chia để trị chạy tốt. Bài luyện tập: tự cài đếm nghịch thế bằng merge sort.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Đoạn qua giữa phải chứa cả $a[\\mathit{mid}]$ và $a[\\mathit{mid} + 1]$, nên hậu tố và tiền tố tốt nhất khởi tạo bằng $-\\infty$ chứ không phải 0. Khởi tạo bằng 0 thì dãy toàn số âm sẽ cho kết quả sai. Tổng có thể vượt `int`, nên dùng `long long`. Khi đếm cặp, nhớ không đếm trùng các cặp nằm trọn trong một nửa.',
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
      explain: 'Mỗi tầng đệ quy duyệt tổng cộng $n$ phần tử, có $\\log n$ tầng nên thời gian là $O(n \\log n)$, bộ nhớ $O(n)$. Biến `leftBest` và `rightBest` khởi tạo bằng `NEG`, một giá trị đủ âm, để dãy toàn số âm vẫn cho đúng đáp án.',
    },
  ],
};

export default content;
