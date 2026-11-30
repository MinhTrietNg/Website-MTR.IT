import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'variables-io',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: '**Biến** là một ô nhớ được đặt tên. Ta cất một giá trị vào biến và lấy ra dùng khi cần. Mỗi biến chỉ chứa một loại giá trị, nên biến chứa số nguyên không chứa được chữ.',
        },
        {
          type: 'p',
          text: 'Loại giá trị đó gọi là **kiểu dữ liệu**. Mỗi kiểu chỉ chứa được số trong một giới hạn. Cất số quá lớn vào biến có kiểu nhỏ thì số bị sai, gọi là tràn số (overflow).',
        },
        {
          type: 'table',
          headers: ['Kiểu', 'Đựng gì', 'Giới hạn (xấp xỉ)', 'Ví dụ'],
          rows: [
            ['`int`', 'Số nguyên', 'Từ $-2{,}1 \\cdot 10^9$ đến $2{,}1 \\cdot 10^9$ (`2147483647`)', '`int tuoi = 13;`'],
            ['`long long`', 'Số nguyên lớn', 'Từ $-9{,}2 \\cdot 10^{18}$ đến $9{,}2 \\cdot 10^{18}$', '`long long dan = 8000000000;`'],
            ['`double`', 'Số thực', 'Khoảng 15 chữ số có nghĩa', '`double diem = 8.75;`'],
            ['`char`', 'Một ký tự', 'Một chữ, chữ số hoặc dấu', "`char lop = 'A';`"],
            ['`bool`', 'Đúng hoặc sai', '`true` (in ra 1), `false` (in ra 0)', '`bool dat = true;`'],
          ],
        },
      ],
    },
    {
      heading: 'Cú pháp và ví dụ',
      blocks: [
        {
          type: 'steps',
          items: [
            '**Khai báo**: `int a;` tạo biến tên `a`. Có thể khai báo nhiều biến và gán luôn: `int a = 5, b = 7;`.',
            '**Nhập**: `cin >> a >> b;` đọc lần lượt hai số. `cin` tự bỏ qua dấu cách và dấu xuống dòng, nên nhập `5 7` hay `5` rồi Enter `7` đều được.',
            '**Xuất**: `cout << a + b << "\\n";` in tổng rồi xuống dòng.',
            '**In số thực**: `cout << fixed << setprecision(2) << x;` in `x` với đúng 2 chữ số sau dấu chấm, có làm tròn. Ví dụ `x = 3.14159` in ra `3.14`, `x = 2.5` in ra `2.50`. Lệnh `fixed << setprecision(k)` có tác dụng với mọi số thực in sau nó, nên chỉ cần viết một lần.',
          ],
        },
        {
          type: 'callout',
          tone: 'info',
          title: 'Vì sao code mẫu đổi sang #include <bits/stdc++.h>?',
          text: 'Ở bài 1 ta chỉ cần `#include <iostream>`, thư viện có `cin` và `cout`. Từ bài này, code mẫu dùng `#include <bits/stdc++.h>`. Một dòng này gồm sẵn mọi thư viện chuẩn như `iostream`, `iomanip` (có `setprecision`), `climits` (có `INT_MAX`) và `cmath`. Nếu em vẫn viết `#include <iostream>` thì phải thêm `#include <iomanip>` khi dùng `setprecision`, nếu không sẽ bị lỗi biên dịch.',
        },
        {
          type: 'callout',
          tone: 'info',
          title: 'Tràn số là gì?',
          text: 'Biến `int` chỉ chứa tới `2147483647`. Tính `2000000000 + 2000000000` bằng `int` thì kết quả sai hẳn, thường ra số âm. Đổi sang `long long` thì được đúng `4000000000`. Bài Vòng lặp sẽ có ví dụ thực tế hơn.',
        },
      ],
    },
    {
      heading: 'Lỗi hay gặp',
      blocks: [
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Dùng `int` khi đề cho số tới $10^{10}$, hoặc khi tổng hay tích có thể vượt 2 tỉ, thì bị tràn số. Dùng biến chưa gán giá trị (`int s; cout << s;`) sẽ in ra số rác. Số thực phải viết `5.5`, viết `5,5` là sai. Quên `fixed` thì `setprecision(2)` hiểu là 2 chữ số có nghĩa, nên `3.14159` in thành `3.1`.',
        },
        {
          type: 'p',
          text: '**Bẫy nhân hai số `int` rồi mới gán vào `long long`.** Cho `int a = 100000, b = 100000;` và viết `long long s = a * b;`. Phép nhân `a * b` của hai số `int` được tính bằng `int` trước, nên đã tràn rồi mới gán vào `s` (máy thường in ra `1410065408` thay vì `10000000000`). Khai báo `long long` ở vế trái không cứu được.',
        },
        {
          type: 'p',
          text: '**Cách sửa:** viết `long long s = 1LL * a * b;` (`1LL` là số `1` kiểu `long long`, kéo cả phép nhân sang `long long`), hoặc khai báo `a`, `b` là `long long` ngay từ đầu.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Thói quen khi đi thi',
          text: 'Đọc kỹ giới hạn trong đề trước khi chọn kiểu. Phân vân thì chọn `long long`. Với số thực, dùng `double` chứ không dùng `float`, vì `float` kém chính xác hơn.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Nhập xuất các kiểu dữ liệu cơ bản',
      source: `// Input: hai số nguyên a b (bỏ dấu đi thì mỗi số không quá 5 * 10^17), một số thực x, một ký tự c
// Output: a + b, x làm tròn 2 chữ số, ký tự c, a > b (1/0), giới hạn int và long long
#include <bits/stdc++.h>   // gồm sẵn iostream, iomanip (cho setprecision), climits (cho INT_MAX)...
using namespace std;

int main() {
    long long a, b;   // long long vì a, b có thể lớn hơn 2.1 tỉ
    double x;
    char c;
    cin >> a >> b >> x >> c;   // cin bỏ qua dấu cách và xuống dòng

    long long tong = a + b;
    bool lonHon = (a > b);     // true hoặc false

    cout << "Tong: " << tong << "\\n";
    cout << fixed << setprecision(2);   // từ đây số thực in 2 chữ số sau dấu chấm
    cout << "x = " << x << "\\n";
    cout << "Ky tu: " << c << "\\n";
    cout << "a > b: " << lonHon << "\\n"; // bool in ra 1 hoặc 0

    // Sức chứa lớn nhất của int và long long
    cout << "INT_MAX = " << INT_MAX << "\\n";
    cout << "LLONG_MAX = " << LLONG_MAX << "\\n";
    return 0;
}
`,
      explain:
        'Chương trình không có vòng lặp, mỗi lệnh chạy đúng một lần. Với Input `5 7 3.14159 A`, Output gồm 6 dòng: `Tong: 12`, `x = 3.14`, `Ky tu: A`, `a > b: 0`, `INT_MAX = 2147483647`, `LLONG_MAX = 9223372036854775807`. Chú ý `fixed << setprecision(2)` chỉ ảnh hưởng số thực, không đổi cách in số nguyên `tong` hay `INT_MAX`.',
    },
  ],
};

export default content;
