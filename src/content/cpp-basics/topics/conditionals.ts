import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'conditionals',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: '**Câu lệnh điều kiện** giúp chương trình làm việc khác nhau tùy theo dữ liệu. Ví dụ cùng một chương trình xếp loại, nhập điểm 9 thì in Giỏi, còn nhập điểm 7 thì in Khá.',
        },
        {
          type: 'p',
          text: 'Điều kiện là một biểu thức cho kết quả đúng (`true`) hoặc sai (`false`), ví dụ `diem >= 8`. Máy kiểm tra từ trên xuống. Gặp nhánh đúng đầu tiên thì máy làm nhánh đó và bỏ qua các nhánh còn lại.',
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
            ['`if (dk) { A } else { B }`', 'Đúng thì làm khối `A`, sai thì làm khối `B`', 'In `"CHAN"` hoặc `"LE"` theo `n % 2 == 0`'],
            ['`if ... else if ... else`', 'Xét nhiều trường hợp lần lượt', 'Giỏi nếu `diem >= 8`, Khá nếu `diem >= 6.5`, còn lại Trung bình'],
            ['`if` lồng trong `if`', 'Xét thêm điều kiện bên trong một nhánh', 'Là tam giác rồi mới xét đều, vuông, cân'],
            ['`dk ? x : y`', 'Toán tử ba ngôi: đúng lấy `x`, sai lấy `y`', '`int mx = (a > b) ? a : b;`'],
            ['`switch (n) { case 1: ... break; default: ... }`', 'Chọn theo giá trị của biến nguyên hoặc ký tự', 'Số tháng ra số ngày'],
          ],
        },
        {
          type: 'p',
          text: 'Xét ví dụ xếp loại với `diem = 7`. Điều kiện `7 >= 8` sai nên máy chuyển sang `7 >= 6.5`, thấy đúng thì in Khá rồi dừng, không xét tiếp nhánh `else`.',
        },
        {
          type: 'p',
          text: 'Số lớn nhất trong ba số `a`, `b`, `c` tính bằng `max({a, b, c})` hoặc `max(a, max(b, c))`.',
        },
      ],
    },
    {
      heading: 'Lỗi hay gặp',
      blocks: [
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bốn lỗi hay gặp',
          text: 'Viết nhầm `if (a = 5)` thay cho `if (a == 5)` thì `a = 5` là phép gán, nên điều kiện luôn đúng. Thừa dấu `;` ngay sau `if (...)` thì câu `if` kết thúc luôn, khối phía sau lúc nào cũng chạy. Quên `{ }` khi nhánh có nhiều lệnh thì chỉ lệnh đầu thuộc `if`. Quên `break` trong `switch` thì máy chạy tràn xuống các `case` bên dưới.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Xét trường hợp có thứ tự',
          text: 'Xét trường hợp đặc biệt trước, trường hợp chung sau. Ở bài tam giác, kiểm tra không phải tam giác trước, rồi tới tam giác đều, rồi tam giác cân. Viết ngược lại thì tam giác đều bị in nhầm là cân. Để kiểm tra `x` từ 0 đến 10, viết `0 <= x && x <= 10`, không viết `0 <= x <= 10`.',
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
        'Chương trình không có vòng lặp, mỗi lệnh chạy nhiều nhất một lần. Ví dụ chạy: Input `3 4 5` cho Output `VUONG`; Input `5 2 2` cho Output `KHONG PHAI TAM GIAC`; Input `7 7 7` cho Output `DEU`. Sau khi sắp xếp, chỉ cần kiểm tra `a + b > c`. Với cạnh nguyên, tam giác không thể vừa vuông vừa cân, nên thứ tự các nhánh không làm mất trường hợp nào.',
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
        'Ví dụ chạy: Input `2` cho Output `28`; Input `7` cho Output `31`; Input `13` cho Output `KHONG HOP LE`. Nhiều `case` viết liền nhau dùng chung một khối lệnh. Lệnh `switch` chỉ dùng được với số nguyên hoặc ký tự, không dùng với số thực hay xâu.',
    },
  ],
};

export default content;
