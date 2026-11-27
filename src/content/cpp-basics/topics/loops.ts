import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'loops',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: 'Vòng lặp giúp máy làm **một việc nhiều lần** mà ta chỉ viết lệnh một lần. Ví dụ đời thường: thầy giáo dặn "chạy 5 vòng sân". Em không cần nghe dặn 5 lần, em chỉ cần đếm: vòng 1, vòng 2, ... đến vòng 5 thì dừng.',
        },
        {
          type: 'list',
          items: [
            '`for`: dùng khi **biết trước số lần lặp** (chạy đúng 5 vòng).',
            '`while`: dùng khi **lặp đến lúc điều kiện sai** (chạy đến khi mệt). Có thể không chạy lần nào.',
            '`do-while`: giống `while` nhưng **luôn chạy ít nhất 1 lần**, kiểm tra điều kiện ở cuối.',
          ],
        },
        {
          type: 'p',
          text: '`break` thoát hẳn khỏi vòng lặp. `continue` bỏ qua phần còn lại của lần lặp này, nhảy sang lần sau. Vòng lặp nằm trong vòng lặp khác gọi là **vòng lặp lồng nhau**: vòng trong chạy hết mỗi lần vòng ngoài chạy một lần.',
        },
      ],
    },
    {
      heading: 'Cú pháp và ví dụ',
      blocks: [
        {
          type: 'table',
          headers: ['Cú pháp', 'Ý nghĩa', 'Ví dụ'],
          rows: [
            ['`for (int i = 1; i <= n; i++) { ... }`', 'Cho `i` chạy từ 1 đến `n`', 'In 1 2 3 4 5 khi `n = 5`'],
            ['`while (n > 0) { ... }`', 'Lặp khi `n > 0` còn đúng', 'Đếm chữ số: chia `n` cho 10 đến khi bằng 0'],
            ['`do { ... } while (dk);`', 'Làm trước, kiểm tra sau', 'Số `0` vẫn được đếm là có 1 chữ số'],
            ['`break;` / `continue;`', 'Thoát vòng / sang lần lặp sau', 'Gặp số 0 thì dừng; gặp số âm thì bỏ qua'],
            ['`for (i...) for (j...)`', 'Vòng lặp lồng nhau', 'In bảng cửu chương 9 x 9'],
          ],
        },
        {
          type: 'callout',
          tone: 'info',
          title: 'Nhắc lại các phép gán gọn (đã học ở bài Phép toán)',
          text: '`i++` nghĩa là `i = i + 1` (tăng `i` thêm 1, dùng để chuyển sang lần lặp sau). `s += i` nghĩa là `s = s + i` (cộng dồn `i` vào tổng `s`). `x /= 10` nghĩa là `x = x / 10` (bỏ chữ số cuối của `x`, ví dụ 1234 thành 123). `T--` nghĩa là `T = T - 1`.',
        },
        {
          type: 'p',
          text: '**Mẫu `while (T--)`** đọc là "lặp T lần, mỗi lần giảm T đi 1". Máy lấy giá trị hiện tại của `T` ra kiểm tra trước, rồi mới giảm. Với `T = 3`: kiểm tra 3 (khác 0, chạy, T thành 2), kiểm tra 2 (chạy, T thành 1), kiểm tra 1 (chạy, T thành 0), kiểm tra 0 thì dừng. Thân vòng chạy đúng 3 lần. Trong C++, số khác 0 được coi là đúng, số 0 được coi là sai.',
        },
        {
          type: 'steps',
          items: [
            '**Bài nhiều test:** "test" là một bộ dữ liệu vào cần giải. Đề nhiều test cho số bộ `T` ở dòng đầu. Viết `cin >> T; while (T--) { ... }`. Mỗi lần lặp đọc và giải đúng một test.',
            '**Đọc đến hết file:** khi đề không cho biết có bao nhiêu số, viết `while (cin >> x) { ... }`. Đọc được số thì lặp, hết dữ liệu thì tự dừng.',
            '**Chạy tay** với `n = 3` trong `for (int i = 1; i <= n; i++) s += i;`: `i = 1` thì `s = 1`, `i = 2` thì `s = 3`, `i = 3` thì `s = 6`, `i = 4` thì điều kiện sai, dừng.',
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
          title: 'Vòng lặp vô hạn',
          text: 'Quên thay đổi biến điều kiện (ví dụ viết `while (n > 0)` mà quên `n /= 10`) thì vòng lặp chạy mãi, bài bị quá thời gian. Một lỗi khác: đặt dấu `;` ngay sau `for (...)` hoặc `while (...)` làm thân vòng lặp bị rỗng.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo nhỏ',
          text: 'Trước khi nộp, chạy tay vòng lặp với `n` nhỏ (0, 1, 2) để chắc chắn cận đúng: `i < n` chạy `n` lần từ 0, còn `i <= n` chạy `n` lần từ 1. Trong vòng lồng nhau, dùng tên biến khác nhau (`i`, `j`) và nhớ `break` chỉ thoát **vòng trong cùng**.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Nhiều test: tổng 1..n và số chữ số của n',
      source: `// Input: dòng đầu T, sau đó T dòng, mỗi dòng một số nguyên n (0 <= n <= 1e6)
// Output: mỗi test in "tổng 1+2+...+n" và "số chữ số của n"
#include <iostream>
using namespace std;

int main() {
    int T;
    cin >> T;
    while (T--) {             // lặp đúng T lần, mỗi lần một test
        int n;
        cin >> n;

        long long s = 0;      // tổng có thể vượt int nên dùng long long
        for (int i = 1; i <= n; i++) {
            s += i;
        }

        int digits = 0, x = n;
        do {                  // do-while: n = 0 vẫn có 1 chữ số
            digits++;
            x /= 10;          // phải đổi x, nếu không sẽ lặp vô hạn
        } while (x > 0);

        cout << s << " " << digits << "\\n";
    }
    return 0;
}
`,
      explain:
        'Vòng `for` chạy đúng `n` lần (n càng lớn thì càng lâu, tăng tỉ lệ thuận), còn `do-while` chạy bằng số chữ số của `n`. `s += i` cộng dồn `i` vào tổng, `x /= 10` bỏ chữ số cuối, `digits++` tăng biến đếm thêm 1. Chú ý `long long` cho tổng và `do-while` để xử lý đúng `n = 0`. Ví dụ chạy: Input gồm 3 dòng `2`, `5`, `0` (T = 2, hai test là 5 và 0) cho Output hai dòng `15 1` và `0 1`.',
    },
    {
      title: 'Đọc đến hết file với while (cin >> x)',
      source: `// Input: nhiều số nguyên, không biết trước số lượng, đọc đến hết file
// Output: tổng các số không âm, dừng sớm nếu gặp số 0
#include <iostream>
using namespace std;

int main() {
    long long x, sum = 0;
    while (cin >> x) {        // hết dữ liệu thì cin >> x trả về sai
        if (x < 0) continue;  // bỏ qua số âm, sang số tiếp theo
        if (x == 0) break;    // gặp 0 thì thoát vòng lặp
        sum += x;
    }
    cout << sum << "\\n";
    return 0;
}
`,
      explain:
        'Mỗi số được đọc đúng một lần, nên thời gian chạy tăng tỉ lệ với số lượng số. `sum += x` cộng dồn `x` vào tổng. Ví dụ chạy: Input `3 -2 4 0 7` cho Output `7` (bỏ qua -2, gặp 0 thì dừng nên không cộng 7). Khi tự chạy thử trên máy, gõ xong dữ liệu thì nhấn Ctrl+Z rồi Enter (Windows) hoặc Ctrl+D (Linux) để báo hết file.',
    },
  ],
};

export default content;
