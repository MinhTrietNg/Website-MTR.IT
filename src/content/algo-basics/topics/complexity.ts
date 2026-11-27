import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'complexity',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Trước khi viết code, ta cần biết chương trình có chạy kịp thời gian không. Máy chấm thường cho 1 giây mỗi test. Trong 1 giây, máy làm được khoảng $10^8$ phép tính đơn giản như cộng, so sánh, gán.',
        },
        {
          type: 'p',
          text: 'Ta không đếm chính xác từng phép tính, chỉ xem số phép tính tăng nhanh thế nào khi $n$ tăng. Cách tăng đó viết bằng ký hiệu **$O$ lớn**. Một vòng lặp $n$ lần là $O(n)$. Hai vòng lặp lồng nhau, mỗi vòng $n$ lần, là $O(n^2)$.',
        },
        {
          type: 'p',
          text: 'Ta bỏ hằng số nhân và bỏ các phần tăng chậm hơn, nên $3n^2 + 5n + 7$ vẫn là $O(n^2)$. Khi $n$ lớn, phần $n^2$ lớn hơn hẳn các phần còn lại.',
        },
        {
          type: 'p',
          text: 'Ví dụ với $n = 10^5$, cách $O(n)$ cần khoảng $10^5$ phép tính, tức khoảng 1 mili giây. Cách $O(n^2)$ cần khoảng $10^{10}$ phép tính, tức khoảng 100 giây, nên chắc chắn quá thời gian.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'p',
          text: 'Số lần chia đôi $n$ cho tới khi còn 1 được ký hiệu là $\\log n$ (logarit cơ số 2); với $n = 10^6$ là khoảng 20. Tích $1 \\cdot 2 \\cdots n$ được ký hiệu là $n!$, đọc là $n$ giai thừa.',
        },
        {
          type: 'steps',
          items: [
            'Đọc giới hạn của $n$ trong đề.',
            'Đếm số vòng lặp lồng nhau trong cách làm của mình để có độ phức tạp $O(\\dots)$.',
            'Thay giá trị lớn nhất của $n$ vào. Nếu kết quả khoảng $10^8$ trở xuống thì cách làm chạy kịp.',
          ],
        },
        {
          type: 'p',
          text: 'Làm ngược lại cũng được: nhìn giới hạn của $n$ để đoán độ phức tạp đề muốn, theo bảng dưới.',
        },
        {
          type: 'table',
          headers: ['Độ phức tạp', '$n$ tối đa (1 giây)', 'Thường gặp ở'],
          rows: [
            ['$O(\\log n)$', 'Cỡ $10^{18}$', 'Tìm kiếm nhị phân'],
            ['$O(n)$', 'Từ $10^7$ đến $10^8$', 'Một vòng lặp'],
            ['$O(n \\log n)$', 'Khoảng $10^6$', 'Sắp xếp'],
            ['$O(n^2)$', 'Từ 5000 đến $10^4$', 'Hai vòng lặp lồng nhau'],
            ['$O(n^3)$', 'Khoảng 500', 'Ba vòng lặp lồng nhau'],
            ['$O(2^n)$', 'Từ 20 đến 25', 'Thử mọi tập con'],
            ['$O(n!)$', 'Từ 10 đến 11', 'Thử mọi hoán vị'],
          ],
        },
        {
          type: 'p',
          text: '**Độ phức tạp bộ nhớ** đo số ô nhớ cần dùng. Mảng $n$ số `int` tốn $4n$ byte. Giới hạn bộ nhớ thường là 256 MB, đủ cho khoảng $6 \\cdot 10^7$ số `int`. Mảng hai chiều $10^4 \\times 10^4$ số `int` đã tốn 400 MB, vượt giới hạn.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Đọc giới hạn trước',
          text: 'Thấy $n \\le 20$ thì nghĩ tới cách thử mọi tập con. Thấy $n \\le 5000$ thì $O(n^2)$ chạy kịp. Thấy $n \\le 10^5$ hoặc $n \\le 10^6$ thì cần $O(n \\log n)$ hoặc $O(n)$.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Đừng quên chi phí ẩn: lệnh `s.find(...)` hay xóa phần tử đầu của `vector` bên trong vòng lặp cũng tốn $O(n)$ mỗi lần. Khi một file có nhiều test, phải nhân thêm với số test.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Cùng một bài, hai độ phức tạp: O(n²) và O(n)',
      source: `// Input: n, sau đó n số nguyên a[i] (|a[i]| <= 10^4)
// Output: tổng mọi tích a[i]*a[j] với i < j (tính 2 cách), rồi số phép nhân của cách 1
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;

    // Cách 1: hai vòng lặp lồng nhau, khoảng n*n/2 phép nhân -> O(n^2)
    long long slow = 0, ops = 0;
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++) {
            slow += a[i] * a[j];
            ops++;
        }

    // Cách 2: (tổng)^2 = tổng bình phương + 2 * (tổng các tích) -> O(n)
    long long s = 0, sq = 0;
    for (int i = 0; i < n; i++) {
        s += a[i];
        sq += a[i] * a[i];
    }
    long long fast = (s * s - sq) / 2;

    cout << slow << " " << fast << "\\n";
    cout << ops << "\\n";
    return 0;
}
`,
      explain:
        'Cách 1 chạy trong $O(n^2)$, cách 2 chạy trong $O(n)$; bộ nhớ của cả hai là $O(n)$. Với $n = 10^5$, cách 1 cần khoảng $5 \\cdot 10^9$ phép nhân nên chạy hàng chục giây, còn cách 2 chỉ lặp $n$ lần, mất khoảng 1 mili giây. Dùng `long long` vì tổng có thể vượt $2 \\cdot 10^9$.',
    },
  ],
};

export default content;
