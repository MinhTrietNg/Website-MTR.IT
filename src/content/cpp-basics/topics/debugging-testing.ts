import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'debugging-testing',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: 'Chương trình chạy đúng ví dụ trong đề chưa chắc đã đúng mọi test. Bộ chấm có hàng chục test, nhiều test được soạn riêng để bắt những lỗi hay gặp. Vì vậy em cần tự soạn test, tự chấm và tự tìm lỗi trước khi máy chấm tìm ra.',
        },
        {
          type: 'list',
          items: [
            '**Đọc đề**: gạch chân dạng input (mấy dòng, mấy số), dạng output (mỗi số một dòng hay cách nhau bằng dấu cách) và giới hạn. Giới hạn cho biết phải dùng `int` hay `long long`, có số âm hay không.',
            '**Test biên**: thử giá trị nhỏ nhất, lớn nhất, các số bằng nhau, số âm, số 0.',
            '**Gỡ lỗi (debug)**: in giá trị trung gian ra `cerr` để xem chương trình sai từ bước nào. Trên hầu hết hệ thống chấm, `cerr` không bị tính vào output, nhưng vẫn nên xóa trước khi nộp.',
          ],
        },
      ],
    },
    {
      heading: 'Cú pháp và ví dụ',
      blocks: [
        {
          type: 'table',
          headers: ['Lỗi', 'Ví dụ sai', 'Cách sửa'],
          rows: [
            ['Chia cho 0', '`tb = sum / n;` khi `n` bằng 0', 'Kiểm tra `if (n == 0)` trước khi chia'],
            ['Quên khởi tạo', '`int s; s += a;`', 'Viết `int s = 0;`'],
            ['Nhầm `=` với `==`', '`if (x = 5)` luôn đúng', 'Viết `if (x == 5)`'],
            ['Sai cận vòng lặp', '`for (i = 1; i < n; i++)` thiếu số cuối', 'Chạy tay với `n` bằng 1 và 2'],
            ['Tràn `int`', 'Cộng $10^5$ số, mỗi số tới $10^9$, vào biến `int`', 'Dùng `long long`'],
            ['So sánh số thực bằng `==`', '`0.1 + 0.2 == 0.3` cho kết quả `false`', 'Dùng `fabs(a - b) < 1e-9`'],
          ],
        },
        {
          type: 'steps',
          items: [
            'Chạy ví dụ trong đề. Nếu sai, in giá trị trung gian để khoanh vùng lỗi.',
            'Tự soạn test biên. Ví dụ với bài trung bình cộng: $n = 1$, mọi số bằng nhau, toàn số âm, có số bằng $10^9$.',
            'Tính tay đáp án cho từng test nhỏ rồi so với output của chương trình.',
            'Sửa xong một lỗi thì chạy lại toàn bộ test cũ, vì sửa chỗ này có thể làm hỏng chỗ khác.',
          ],
        },
      ],
    },
    {
      heading: 'Lỗi hay gặp',
      blocks: [
        {
          type: 'callout',
          tone: 'warn',
          title: 'Số thực không chính xác tuyệt đối',
          text: 'Máy tính chỉ lưu `0.1` gần đúng, nên `0.1 + 0.2` không bằng đúng `0.3`. Không so sánh hai số thực bằng `==`. Coi hai số `a`, `b` là bằng nhau khi `fabs(a - b) < eps`, với `eps` là một số nhỏ như `1e-9`.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Thói quen tốt',
          text: 'Đặt dòng debug giữa `#ifdef DEBUG` và `#endif`. Biên dịch kèm `-DDEBUG` thì dòng đó chạy, biên dịch bình thường thì nó bị bỏ qua, nên nộp bài không sợ in thừa. Cách tự sinh test ngẫu nhiên để so với lời giải trâu (stress test) sẽ học ở bài vét cạn.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Trung bình cộng an toàn, có dòng debug',
      source: `// Input: n (0 <= n <= 1e5), tiếp theo n số nguyên |a_i| <= 1e9
// Output: tổng, trung bình cộng (2 chữ số thập phân), YES nếu trung bình là số nguyên
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    long long sum = 0;              // khởi tạo bằng 0, dùng long long tránh tràn
    for (int i = 1; i <= n; i++) {  // cận 1..n: đúng n lần
        long long a;
        cin >> a;
        sum += a;
#ifdef DEBUG
        cerr << "i = " << i << ", a = " << a << ", sum = " << sum << "\\n";
#endif
    }

    if (n == 0) {                   // test biên: tránh chia cho 0
        cout << 0 << "\\n" << "0.00" << "\\n" << "YES" << "\\n";
        return 0;
    }

    double avg = (double)sum / n;   // ép kiểu, nếu không sẽ là phép chia nguyên
    bool isInt = fabs(avg - round(avg)) < 1e-9; // không so sánh số thực bằng ==

    cout << sum << "\\n";
    cout << fixed << setprecision(2) << avg << "\\n";
    cout << (isInt ? "YES" : "NO") << "\\n";
    return 0;
}
`,
      explain:
        'Chương trình chạy trong $O(n)$, tức số bước tỉ lệ với $n$. Input `4` rồi `1 2 3 4` cho Output ba dòng `10`, `2.50`, `NO`; Input `0` cho Output `0`, `0.00`, `YES`. Ba chỗ cần chú ý là xét riêng trường hợp $n = 0$ trước khi chia, ép `(double)` để không bị chia nguyên và so sánh số thực bằng `eps`. Biên dịch kèm `-DDEBUG` để xem các dòng `cerr`.',
    },
  ],
};

export default content;
