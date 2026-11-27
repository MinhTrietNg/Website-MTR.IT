import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'complexity',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Trước khi viết code, ta cần biết chương trình có chạy kịp thời gian không. Máy chấm thường cho **1 giây**, và trong 1 giây máy làm được khoảng `10^8` phép tính đơn giản (cộng, so sánh, gán).',
        },
        {
          type: 'p',
          text: 'Ta không đếm chính xác từng phép tính. Ta chỉ xem số phép tính **tăng theo n như thế nào** và viết bằng ký hiệu O lớn. Một vòng lặp `n` lần là `O(n)`. Hai vòng lặp lồng nhau, mỗi vòng `n` lần, là `O(n^2)`. Ta bỏ hằng số và bỏ phần nhỏ: `3n^2 + 5n + 7` vẫn là `O(n^2)`.',
        },
        {
          type: 'p',
          text: 'Ví dụ: với `n = 10^5`, cách `O(n)` cần khoảng `10^5` phép tính, xong ngay. Cách `O(n^2)` cần khoảng `10^10` phép tính, tức khoảng 100 giây: chắc chắn quá thời gian.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Đọc giới hạn `n` trong đề.',
            'Đếm số vòng lặp lồng nhau trong cách làm của mình để có `O(...)`.',
            'Thay `n` lớn nhất vào. Nếu kết quả khoảng `10^8` trở xuống thì yên tâm.',
            'Làm ngược lại cũng được: nhìn `n` trong đề để đoán độ phức tạp đề muốn, theo bảng dưới.',
          ],
        },
        {
          type: 'table',
          headers: ['Độ phức tạp', 'n tối đa trong 1 giây (ước lượng)', 'Thường gặp ở'],
          rows: [
            ['`O(log n)`', 'Rất lớn, cỡ `10^18`', 'Tìm kiếm nhị phân'],
            ['`O(n)`', 'Khoảng `10^7` – `10^8`', 'Một vòng lặp'],
            ['`O(n log n)`', 'Khoảng `10^6`', 'Sắp xếp'],
            ['`O(n^2)`', 'Khoảng `5000` – `10^4`', 'Hai vòng lặp lồng nhau'],
            ['`O(n^3)`', 'Khoảng `500`', 'Ba vòng lặp lồng nhau'],
            ['`O(2^n)`', 'Khoảng `20` – `25`', 'Thử mọi tập con'],
            ['`O(n!)`', 'Khoảng `10` – `11`', 'Thử mọi hoán vị'],
          ],
        },
        {
          type: 'p',
          text: '**Độ phức tạp bộ nhớ** đo số ô nhớ cần dùng. Mảng `n` số `int` tốn `4n` byte. Giới hạn thường là 256 MB, đủ cho khoảng `6 · 10^7` số `int`. Mảng 2 chiều `10^4 × 10^4` số `int` đã tốn 400 MB, quá giới hạn.',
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
          text: 'Thấy `n ≤ 20` hãy nghĩ tới thử mọi tập con. Thấy `n ≤ 5000` thì `O(n^2)` được. Thấy `n ≤ 10^5` hoặc `10^6` thì cần `O(n log n)` hoặc `O(n)`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Đừng quên chi phí ẩn: một lệnh như `s.find(...)` hay xóa phần tử đầu `vector` bên trong vòng lặp cũng tốn `O(n)`. Khi có nhiều test trong một file, phải nhân thêm với số test.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Cùng một bài, hai độ phức tạp: O(n^2) và O(n)',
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
        'Cách 1 là `O(n^2)`, cách 2 là `O(n)`, bộ nhớ đều `O(n)`. Thử `n = 10^5` sẽ thấy cách 1 chạy hàng chục giây trong khi cách 2 xong tức thì; dùng `long long` vì tổng có thể vượt `2 · 10^9`.',
    },
  ],
};

export default content;
