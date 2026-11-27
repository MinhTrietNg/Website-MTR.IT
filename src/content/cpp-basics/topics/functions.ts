import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'functions',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: 'Một **hàm** giống một chiếc máy xay sinh tố: em bỏ nguyên liệu vào (**tham số**), máy làm việc, rồi đưa ra một cốc sinh tố (**giá trị trả về**). Viết hàm một lần, gọi bao nhiêu lần cũng được, chương trình ngắn và dễ sửa hơn.',
        },
        {
          type: 'p',
          text: '**Tham trị** là đưa cho hàm một bản photo: hàm viết lên bản photo thì bản gốc không đổi. **Tham chiếu** (thêm dấu `&`) là đưa chính bản gốc: hàm sửa gì, bản gốc đổi theo.',
        },
        {
          type: 'p',
          text: 'Biến khai báo trong hàm là **biến cục bộ**, chỉ sống trong hàm đó. Biến khai báo ngoài mọi hàm là **biến toàn cục**, hàm nào cũng dùng được và tự được gán bằng 0.',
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
            ['`int binhPhuong(int x) { return x * x; }`', 'Hàm nhận `int`, trả về `int`', '`binhPhuong(5)` là 25'],
            ['`void inDong(int x) { ... }`', '`void`: hàm không trả về gì', '`inDong(3);`'],
            ['`void tang(int x) { x++; }`', 'Tham trị: chỉ sửa bản sao', 'Gọi xong, biến gốc không đổi'],
            ['`void tang(int &x) { x++; }`', 'Tham chiếu: sửa thẳng biến gốc', 'a = 5, gọi `tang(a)` thì a = 6'],
            ['`long long tong(const vector<int> &a)`', 'Truyền vector bằng tham chiếu hằng: không chép, không cho sửa', 'Nhanh khi vector lớn'],
            ['`void f(int a[], int n)`', 'Mảng thường luôn được truyền như tham chiếu', 'Sửa `a[i]` trong hàm thì mảng gốc đổi'],
          ],
        },
        {
          type: 'steps',
          items: [
            'Viết hàm **trước** `main` (hoặc khai báo nguyên mẫu trước).',
            'Chọn kiểu trả về; mọi nhánh của hàm không phải `void` đều phải có `return`.',
            'Muốn hàm sửa được biến bên ngoài, hoặc muốn tránh chép vector lớn, thì thêm `&`.',
            'Gọi hàm trong `main` với đúng số lượng và đúng kiểu tham số.',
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
          title: 'Bẫy khi thi',
          text: 'Quên `&` khi truyền `vector` hay `string` lớn: mỗi lần gọi hàm sẽ chép cả mảng, gọi nhiều lần là quá thời gian. Hàm `int` mà quên `return` ở một nhánh thì kết quả là rác. Đặt tên biến cục bộ trùng biến toàn cục sẽ **che** biến toàn cục, dễ nhầm.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo',
          text: 'Mảng lớn (cỡ 10^6 phần tử) nên khai báo **toàn cục**: không bị tràn bộ nhớ ngăn xếp và tự bằng 0. Biến đếm, biến tạm thì để cục bộ cho gọn.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Tham trị, tham chiếu và truyền vector vào hàm',
      source: `// Input: dòng 1 là n, dòng 2 là n số nguyên
// Output: tổng, số lớn nhất, dãy sau khi nhân đôi, minh hoạ tham trị và tham chiếu
#include <bits/stdc++.h>
using namespace std;

int soLanGoi = 0;  // biến toàn cục, tự bằng 0

long long tong(const vector<int> &a) {  // & để không chép, const để không sửa
    soLanGoi++;
    long long s = 0;                    // biến cục bộ
    for (int x : a) s += x;
    return s;
}

int lonNhat(const vector<int> &a) {
    soLanGoi++;
    int m = a[0];
    for (int x : a) if (x > m) m = x;
    return m;
}

void nhanDoi(vector<int> &a) {  // tham chiếu: sửa thẳng vector gốc
    soLanGoi++;
    for (int &x : a) x *= 2;
}

void tangThu(int x) { x++; }     // tham trị: chỉ sửa bản sao
void tangThat(int &x) { x++; }   // tham chiếu: sửa biến gốc

int main() {
    int n;
    cin >> n;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];

    cout << "Tong: " << tong(a) << "\\n";
    cout << "Lon nhat: " << lonNhat(a) << "\\n";
    nhanDoi(a);
    cout << "Nhan doi:";
    for (int x : a) cout << " " << x;
    cout << "\\n";

    int b = 5;
    tangThu(b);
    cout << "Sau tangThu: " << b << "\\n";   // vẫn 5
    tangThat(b);
    cout << "Sau tangThat: " << b << "\\n";  // thành 6
    cout << "So lan goi: " << soLanGoi << "\\n";
    return 0;
}
`,
      explain:
        'Mỗi hàm duyệt vector một lần nên tốn `O(n)`; nhờ `&` nên không mất thêm thời gian chép vector. Hàm `lonNhat` giả sử `n >= 1`.',
    },
  ],
};

export default content;
