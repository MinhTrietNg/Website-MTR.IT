import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'operators-expressions',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: '**Biểu thức** là một công thức để máy tính tính ra giá trị, giống như ta bấm máy tính bỏ túi: `(a + b) * 2`. Các dấu `+`, `*`, `<`, `&&`... gọi là **phép toán**.',
        },
        {
          type: 'p',
          text: 'Điểm cần nhớ nhất: trong C++, **số nguyên chia số nguyên ra số nguyên**. Chia 7 cái kẹo cho 2 bạn: mỗi bạn được `7 / 2 = 3` cái, còn dư `7 % 2 = 1` cái. Muốn ra `3.5` thì một trong hai số phải là số thực.',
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
            ['`+ - *`', 'Cộng, trừ, nhân', '`7 * 2` ra `14`'],
            ['`/` (hai số nguyên)', 'Chia nguyên, bỏ phần lẻ (làm tròn về 0)', '`7 / 2` ra `3`; `-7 / 2` ra `-3`'],
            ['`%`', 'Chia lấy dư, dấu theo số bị chia', '`7 % 2` ra `1`; `-7 % 2` ra `-1`; `7 % -2` ra `1`'],
            ['`/` có số thực', 'Chia bình thường', '`7.0 / 2` ra `3.5`'],
            ['`(double)a / b`', 'Ép kiểu `a` sang số thực trước khi chia', '`a = 7, b = 2` ra `3.5`'],
            ['`== != < > <= >=`', 'So sánh, kết quả `true`/`false`', '`3 != 4` là `true`'],
            ['`&& || !`', 'Và, hoặc, phủ định', '`x > 0 && x < 10`'],
            ['`sqrt(x)`, `abs(x)`, `pow(a, b)`', 'Căn bậc hai, trị tuyệt đối, lũy thừa (thư viện cmath)', '`sqrt(16)` ra `4`, `abs(-5)` ra `5`, `pow(2, 10)` ra `1024`'],
            ['`1LL * a * b`', 'Nhân bằng `long long`, tránh tràn', '`a = b = 10^9` ra `10^18`'],
          ],
        },
        {
          type: 'p',
          text: '**Phép gán** cất một giá trị vào biến. Dấu `=` trong C++ **không** phải "bằng nhau" như trong toán mà là "cất vào": `a = a + 5` nghĩa là lấy giá trị cũ của `a` cộng 5 rồi cất lại vào `a`. Vì kiểu viết này rất hay dùng nên C++ có cách viết gọn bên dưới (giả sử lúc đầu `a = 10`, mỗi dòng tính riêng từ `a = 10`).',
        },
        {
          type: 'table',
          headers: ['Cú pháp', 'Viết đầy đủ', 'Ví dụ với a = 10'],
          rows: [
            ['`a = 7`', 'Cất 7 vào `a` (giá trị cũ mất đi)', '`a` thành `7`'],
            ['`a += 5`', '`a = a + 5`', '`a` thành `15`'],
            ['`a -= 3`', '`a = a - 3`', '`a` thành `7`'],
            ['`a *= 2`', '`a = a * 2`', '`a` thành `20`'],
            ['`a /= 3`', '`a = a / 3` (chia nguyên)', '`a` thành `3`'],
            ['`a %= 4`', '`a = a % 4`', '`a` thành `2`'],
            ['`a++`', '`a = a + 1` (tăng thêm 1)', '`a` thành `11`'],
            ['`a--`', '`a = a - 1` (giảm đi 1)', '`a` thành `9`'],
          ],
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Ví dụ: cộng dồn và tách chữ số',
          text: 'Muốn tính tổng ba số vừa nhập: `s = 0; s += x; s += y; s += z;`. Muốn bỏ chữ số cuối của `n = 1234`: `n /= 10;` làm `n` thành `123`. Hai mẫu `s += ...` và `n /= 10` sẽ gặp lại rất nhiều ở bài Vòng lặp.',
        },
        {
          type: 'p',
          text: '**Thứ tự ưu tiên** (cao xuống thấp): `!` → `* / %` → `+ -` → `< > <= >=` → `== !=` → `&&` → `||` → `=`. Ví dụ `2 + 3 * 4` ra `14`. Không chắc thì cứ thêm ngoặc tròn.',
        },
      ],
    },
    {
      heading: 'Lỗi hay gặp',
      blocks: [
        {
          type: 'callout',
          tone: 'warn',
          title: 'Tràn số khi nhân',
          text: '`int` chứa tới khoảng `2.1 × 10^9`, `long long` tới khoảng `9.2 × 10^18`. Với `int a = b = 10^9`, viết `long long c = a * b;` vẫn **sai**: `a * b` được tính bằng `int` và tràn trước khi gán. Phải viết `1LL * a * b` (số `1LL` đứng đầu). Viết `a * b * 1LL` vẫn sai vì `a * b` đã tính trước.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Hàm cmath trả về số thực',
          text: '`pow` và `sqrt` trả về `double`, có thể lệch rất nhỏ. `(int)pow(10, 2)` có lúc ra `99` trên một số trình biên dịch cũ. Với số nguyên, tự nhân bằng vòng lặp hoặc viết `x * x` thay cho `pow(x, 2)`.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Số dư không âm',
          text: 'Khi `a` có thể âm và `m > 0`, dùng `((a % m) + m) % m` để luôn được số dư trong đoạn `[0, m - 1]`. Ví dụ `a = -7, m = 2` ra `1`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Các phép toán trên hai số nguyên',
      source: `// Input: hai số nguyên a b với |a| <= 10^9, 0 < b <= 10^9
// Output: tổng, hiệu, tích, thương nguyên, số dư, thương thực, số dư không âm, căn |a|
#include <bits/stdc++.h>   // gồm sẵn mọi thư viện: iostream, iomanip, cmath...
using namespace std;

int main() {
    int a, b;
    cin >> a >> b;

    cout << "a + b = " << 1LL * a + b << "\\n";  // ở giới hạn này tổng chưa tràn int, 1LL chỉ để an toàn
    cout << "a - b = " << 1LL * a - b << "\\n";
    cout << "a * b = " << 1LL * a * b << "\\n";  // 1LL đứng đầu để nhân bằng long long
    cout << "a / b = " << a / b << "\\n";        // chia nguyên, làm tròn về 0
    cout << "a % b = " << a % b << "\\n";        // dấu theo a

    cout << fixed << setprecision(3);
    cout << "a / b (so thuc) = " << (double)a / b << "\\n";

    int du = ((a % b) + b) % b;                  // luôn nằm trong [0, b - 1]
    cout << "so du khong am = " << du << "\\n";

    cout << "sqrt(|a|) = " << sqrt((double)abs(a)) << "\\n";
    return 0;
}
`,
      explain:
        'Chương trình chỉ chạy mỗi lệnh một lần nên kết thúc gần như ngay lập tức. Phép **nhân** `a * b` thật sự có thể vượt `int` (tới `10^18`) nên bắt buộc có `1LL`; với tổng và hiệu ở giới hạn này chưa tràn, `1LL` chỉ để an toàn. Ví dụ chạy: Input `-7 2` cho Output `a + b = -5`, `a - b = -9`, `a * b = -14`, `a / b = -3`, `a % b = -1`, `a / b (so thuc) = -3.500`, `so du khong am = 1`, `sqrt(|a|) = 2.646` (mỗi kết quả một dòng).',
    },
    {
      title: 'Phép gán gộp, ++ và --',
      source: `// Input: một số nguyên n (0 <= n <= 10^9)
// Output: giá trị của biến sau từng phép gán, rồi tổng ba chữ số cuối của n
#include <bits/stdc++.h>   // gồm sẵn mọi thư viện
using namespace std;

int main() {
    int n;
    cin >> n;

    int a = 10;
    a += 5;   cout << "a += 5  -> " << a << "\\n";   // a = a + 5
    a -= 3;   cout << "a -= 3  -> " << a << "\\n";   // a = a - 3
    a *= 2;   cout << "a *= 2  -> " << a << "\\n";   // a = a * 2
    a /= 5;   cout << "a /= 5  -> " << a << "\\n";   // chia nguyên
    a %= 3;   cout << "a %= 3  -> " << a << "\\n";   // lấy dư
    a++;      cout << "a++     -> " << a << "\\n";   // tăng 1
    a--;      cout << "a--     -> " << a << "\\n";   // giảm 1

    int s = 0;
    s += n % 10;  n /= 10;   // cộng chữ số cuối rồi bỏ nó đi
    s += n % 10;  n /= 10;
    s += n % 10;  n /= 10;
    cout << "Tong 3 chu so cuoi: " << s << "\\n";
    return 0;
}
`,
      explain:
        'Mỗi dòng đổi giá trị của `a` dựa trên giá trị ngay trước đó: 10 → 15 → 12 → 24 → 4 → 1 → 2 → 1. Ba dòng cuối dùng `s += n % 10` để cộng chữ số cuối và `n /= 10` để bỏ chữ số đó. Ví dụ chạy: Input `1234` cho Output 7 dòng `a += 5  -> 15`, `a -= 3  -> 12`, `a *= 2  -> 24`, `a /= 5  -> 4`, `a %= 3  -> 1`, `a++     -> 2`, `a--     -> 1`, rồi dòng `Tong 3 chu so cuoi: 9` (vì 4 + 3 + 2 = 9).',
    },
  ],
};

export default content;
