import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'conditionals',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: 'Cuộc sống luôn có lựa chọn: **nếu** trời mưa **thì** mang áo mưa, **ngược lại** thì đội mũ. Câu lệnh điều kiện giúp chương trình làm việc khác nhau tùy theo dữ liệu, giống người đứng ở ngã ba đường chọn lối đi.',
        },
        {
          type: 'p',
          text: 'Điều kiện là một biểu thức cho kết quả đúng (`true`) hoặc sai (`false`), ví dụ `diem >= 8`. Máy kiểm tra từ trên xuống, gặp nhánh **đầu tiên** đúng thì làm nhánh đó và bỏ qua các nhánh còn lại.',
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
            ['`if (dk) { ... }`', 'Đúng thì làm, sai thì bỏ qua', '`if (n < 0) n = -n;`'],
            ['`if (dk) { A } else { B }`', 'Đúng làm A, sai làm B', 'In `"CHAN"` hoặc `"LE"` theo `n % 2 == 0`'],
            ['`if ... else if ... else`', 'Xét nhiều trường hợp lần lượt', 'Điểm `>= 8` Giỏi, `>= 6.5` Khá, còn lại Trung bình'],
            ['`if` lồng trong `if`', 'Xét thêm điều kiện bên trong một nhánh', 'Là tam giác rồi mới xét đều, vuông, cân'],
            ['`dk ? x : y`', 'Toán tử ba ngôi: đúng lấy `x`, sai lấy `y`', '`int mx = (a > b) ? a : b;`'],
            ['`switch (n) { case 1: ... break; default: ... }`', 'Chọn theo **giá trị** của biến nguyên hoặc ký tự', 'Số tháng ra số ngày'],
          ],
        },
        {
          type: 'p',
          text: 'Ví dụ xếp loại với `diem = 7`: `7 >= 8` sai, chuyển sang `7 >= 6.5` đúng, in **Khá** và dừng, không xét tiếp nhánh `else`.',
        },
        {
          type: 'p',
          text: 'So sánh nhiều giá trị: số lớn nhất của ba số là `max({a, b, c})` hoặc `max(a, max(b, c))`.',
        },
      ],
    },
    {
      heading: 'Lỗi hay gặp',
      blocks: [
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bốn lỗi kinh điển',
          text: '(1) Viết `if (a = 5)` thay vì `if (a == 5)`: đây là **gán**, điều kiện luôn đúng. (2) Thừa dấu `;` ngay sau `if (...)`: câu `if` kết thúc luôn, khối phía sau lúc nào cũng chạy. (3) Quên `{ }` khi nhánh có nhiều lệnh: chỉ lệnh đầu thuộc `if`. (4) Quên `break` trong `switch`: chạy tràn xuống các `case` bên dưới.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Xét trường hợp có thứ tự',
          text: 'Xét trường hợp **đặc biệt trước, chung sau**: kiểm tra "không phải tam giác" trước, rồi "đều", rồi "cân". Viết ngược lại thì tam giác đều sẽ bị in nhầm là cân. Viết `0 <= x && x <= 10`, không viết `0 <= x <= 10`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Phân loại tam giác bằng if / else if',
      source: `// Input: ba số nguyên dương a b c (<= 10^9) là độ dài ba cạnh
// Output: KHONG PHAI TAM GIAC / DEU / VUONG / CAN / THUONG
#include <bits/stdc++.h>
using namespace std;

int main() {
    long long a, b, c;   // long long: a + b và a * a có thể vượt int
    cin >> a >> b >> c;

    // Sắp xếp để a <= b <= c, khi đó c là cạnh lớn nhất
    if (a > b) swap(a, b);
    if (b > c) swap(b, c);
    if (a > b) swap(a, b);

    if (a + b <= c) {                       // trường hợp đặc biệt xét trước
        cout << "KHONG PHAI TAM GIAC\\n";
    } else if (a == c) {                    // a <= b <= c và a == c nên ba cạnh bằng nhau
        cout << "DEU\\n";
    } else if (a * a + b * b == c * c) {    // Pytago đảo, c là cạnh huyền
        cout << "VUONG\\n";
    } else if (a == b || b == c) {
        cout << "CAN\\n";
    } else {
        cout << "THUONG\\n";
    }
    return 0;
}
`,
      explain:
        'Mỗi lệnh chỉ chạy một lần nên chương trình xong ngay. Ví dụ chạy: Input `3 4 5` cho Output `VUONG`; Input `5 2 2` cho Output `KHONG PHAI TAM GIAC`; Input `7 7 7` cho Output `DEU`. Sau khi sắp xếp chỉ cần kiểm tra `a + b > c`; với cạnh nguyên, tam giác không thể vừa vuông vừa cân nên thứ tự nhánh không làm mất trường hợp nào.',
    },
    {
      title: 'Số ngày của một tháng bằng switch',
      source: `// Input: một số nguyên m là số tháng (năm không nhuận)
// Output: số ngày của tháng m, hoặc "KHONG HOP LE"
#include <bits/stdc++.h>
using namespace std;

int main() {
    int m;
    cin >> m;
    switch (m) {
        case 1: case 3: case 5: case 7: case 8: case 10: case 12:
            cout << 31 << "\\n";
            break;                 // không có break sẽ chạy tràn xuống case dưới
        case 4: case 6: case 9: case 11:
            cout << 30 << "\\n";
            break;
        case 2:
            cout << 28 << "\\n";
            break;
        default:                   // mọi giá trị không khớp case nào
            cout << "KHONG HOP LE\\n";
    }
    return 0;
}
`,
      explain:
        'Ví dụ chạy: Input `2` cho Output `28`; Input `7` cho Output `31`; Input `13` cho Output `KHONG HOP LE`. Nhiều `case` viết liền nhau dùng chung một khối lệnh; `switch` chỉ dùng được với số nguyên hoặc ký tự, không dùng với số thực hay xâu.',
    },
  ],
};

export default content;
