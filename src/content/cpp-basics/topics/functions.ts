import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'functions',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: 'Một **hàm** là một đoạn code được đặt tên. Hàm nhận dữ liệu vào qua các tham số, xử lý, rồi trả ra một kết quả gọi là giá trị trả về. Máy xay sinh tố cũng vậy: nguyên liệu bỏ vào là tham số, cốc sinh tố đưa ra là giá trị trả về. Viết hàm một lần rồi gọi bao nhiêu lần cũng được, nên chương trình ngắn và dễ sửa hơn.',
        },
        {
          type: 'p',
          text: 'Có hai cách đưa tham số vào hàm:',
        },
        {
          type: 'list',
          items: [
            '**Tham trị**: hàm nhận một bản sao của biến. Hàm sửa bản sao thì biến gốc không đổi.',
            '**Tham chiếu** (thêm dấu `&`): hàm nhận chính bản gốc. Hàm sửa gì thì bản gốc đổi theo.',
          ],
        },
        {
          type: 'p',
          text: 'Biến cũng chia làm hai loại theo chỗ khai báo:',
        },
        {
          type: 'list',
          items: [
            '**Biến cục bộ**: khai báo trong một hàm, chỉ tồn tại và dùng được trong hàm đó.',
            '**Biến toàn cục**: khai báo ngoài mọi hàm, hàm nào cũng dùng được và tự được gán bằng 0.',
          ],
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
            ['`int binhPhuong(int x) { return x * x; }`', 'Hàm nhận `int`, trả về `int`', '`binhPhuong(5)` trả về 25'],
            ['`void inDong(int x) { ... }`', '`void`: hàm không trả về gì', '`inDong(3);`'],
            ['`void tang(int x) { x++; }`', 'Tham trị: chỉ sửa bản sao', 'Gọi xong, biến gốc không đổi'],
            ['`void tang(int &x) { x++; }`', 'Tham chiếu: sửa thẳng biến gốc', 'Với `a = 5`, gọi `tang(a)` xong thì `a` bằng 6'],
            ['`long long tong(const vector<int> &a)`', 'Truyền vector bằng tham chiếu hằng: không chép, không cho sửa', 'Nhanh khi vector lớn'],
            ['`void f(int a[], int n)`', 'Mảng thường luôn được truyền như tham chiếu', 'Sửa `a[i]` trong hàm thì mảng gốc đổi theo'],
          ],
        },
        {
          type: 'steps',
          items: [
            'Viết hàm ở phía trên `main`, hoặc chỉ khai báo nguyên mẫu của hàm ở đó rồi viết thân hàm phía dưới.',
            'Chọn kiểu trả về. Hàm không phải `void` thì mọi nhánh đều phải có `return`.',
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
          text: 'Quên `&` khi truyền `vector` hay `string` lớn thì mỗi lần gọi hàm sẽ chép cả mảng, gọi nhiều lần là quá thời gian. Hàm `int` mà quên `return` ở một nhánh thì kết quả là giá trị rác. Đặt biến cục bộ trùng tên biến toàn cục thì trong hàm đó, tên này được hiểu là biến cục bộ và biến toàn cục bị che mất.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo',
          text: 'Mảng lớn, cỡ $10^6$ phần tử, nên khai báo toàn cục. Khi đó mảng không làm tràn bộ nhớ ngăn xếp và mọi phần tử tự bằng 0. Biến đếm, biến tạm thì để cục bộ cho gọn.',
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
        'Mỗi hàm duyệt vector một lần nên tốn $O(n)$, tức số bước tỉ lệ với số phần tử $n$. Nhờ có `&`, hàm không mất thêm thời gian chép vector. Hàm `lonNhat` giả sử $n \\ge 1$, vì nó lấy `a[0]` làm giá trị ban đầu.',
    },
  ],
};

export default content;
