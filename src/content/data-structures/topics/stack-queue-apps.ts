import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'stack-queue-apps',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Ngăn xếp (stack)** là cấu trúc mà phần tử vào sau cùng được lấy ra trước, giống một chồng đĩa. Quy tắc này gọi là LIFO (vào sau, ra trước). Đẩy 1, 2, 3 vào rồi lấy hết ra, ta được 3, 2, 1.',
        },
        {
          type: 'p',
          text: '**Hàng đợi (queue)** là cấu trúc mà phần tử vào trước được lấy ra trước, giống hàng người mua vé. Quy tắc này gọi là FIFO (vào trước, ra trước). Đẩy 1, 2, 3 vào rồi lấy hết ra, ta được 1, 2, 3.',
        },
        {
          type: 'p',
          text: 'Cả hai đều cài được bằng một mảng. Stack chỉ cần thêm biến `top` trỏ vào đỉnh. Queue cần hai chỉ số: $l$ trỏ vào phần tử đứng đầu, $r$ trỏ vào ô trống ngay sau cuối hàng. Mọi thao tác đều tốn $O(1)$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'table',
          headers: ['Thao tác', 'Stack bằng mảng', 'Queue bằng mảng'],
          rows: [
            ['Thêm $x$', '`st[++top] = x`', '`q[r++] = x`'],
            ['Xem phần tử sẽ lấy', '`st[top]`', '`q[l]`'],
            ['Lấy ra', '`top--`', '`l++`'],
            ['Kiểm tra rỗng', '`top == 0`', '`l == r`'],
          ],
        },
        {
          type: 'p',
          text: 'Kiểm tra dãy ngoặc đúng bằng stack:',
        },
        {
          type: 'steps',
          items: [
            'Duyệt từng ký tự. Gặp ngoặc mở thì đẩy vào stack.',
            'Gặp ngoặc đóng mà stack rỗng, hoặc đỉnh không phải ngoặc mở cùng loại, thì dãy sai. Nếu khớp thì lấy đỉnh ra.',
            'Duyệt xong mà stack còn ngoặc thì dãy sai, stack rỗng thì dãy đúng. Ví dụ `([)]` sai vì gặp `)` khi đỉnh là `[`.',
          ],
        },
        {
          type: 'p',
          text: 'Biểu thức hậu tố viết toán tử sau hai số mà nó tác động. Tính giá trị biểu thức hậu tố bằng stack:',
        },
        {
          type: 'steps',
          items: [
            'Gặp số thì đẩy vào stack.',
            'Gặp toán tử thì lấy ra số $b$ trước, số $a$ sau. Tính kết quả với $a$ đứng bên trái, $b$ đứng bên phải toán tử, ví dụ $a - b$, rồi đẩy kết quả vào.',
            'Hết biểu thức, số duy nhất còn trong stack là đáp án.',
          ],
        },
        {
          type: 'p',
          text: 'Bảng dưới tính biểu thức `8 3 - 2 *`, tức $(8 - 3) \\cdot 2$.',
        },
        {
          type: 'table',
          headers: ['Đọc', 'Việc làm', 'Stack sau bước'],
          rows: [
            ['`8`', 'đẩy 8', '8'],
            ['`3`', 'đẩy 3', '8 3'],
            ['`-`', '$b = 3$, $a = 8$, đẩy $8 - 3 = 5$', '5'],
            ['`2`', 'đẩy 2', '5 2'],
            ['`*`', '$b = 2$, $a = 5$, đẩy $5 \\cdot 2 = 10$', '10'],
          ],
        },
        {
          type: 'p',
          text: '**Mô phỏng xử lý theo lượt** dùng queue. Mỗi việc ở đầu hàng được làm tối đa $t$ đơn vị thời gian. Nếu chưa xong, việc đó quay lại cuối hàng với thời gian còn lại. Nhờ queue, các việc được làm lần lượt theo đúng thứ tự.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo',
          text: 'Cài stack, queue bằng mảng tĩnh vừa nhanh vừa dễ gỡ lỗi. Với queue mô phỏng nhiều lượt, cấp mảng đủ lớn cho tổng số lần đẩy, hoặc dùng `queue` của STL.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Luôn kiểm tra stack rỗng trước khi lấy ra. Với phép trừ và phép chia trong biểu thức hậu tố, số lấy ra đầu tiên là số bên phải. Kết quả trung gian có thể vượt `int`, nên dùng `long long`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Kiểm tra dãy ngoặc đúng bằng stack trên mảng',
      source: `// Input: một xâu gồm các kí tự ( ) [ ] { }, độ dài tới 1e6
// Output: YES nếu là dãy ngoặc đúng, ngược lại NO
#include <bits/stdc++.h>
using namespace std;

char st[1000005];
int top = 0;

char openOf(char c) {
    if (c == ')') return '(';
    if (c == ']') return '[';
    return '{';
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string s;
    cin >> s;
    bool ok = true;
    for (char c : s) {
        if (c == '(' || c == '[' || c == '{') {
            st[++top] = c;                       // ngoặc mở: đẩy vào
        } else {
            if (top == 0 || st[top] != openOf(c)) { // rỗng hoặc sai loại
                ok = false;
                break;
            }
            top--;                               // khớp: lấy ra
        }
    }
    if (top != 0) ok = false;                    // còn ngoặc mở thừa
    cout << (ok ? "YES" : "NO") << "\\n";
    return 0;
}
`,
      explain:
        'Gọi $n$ là độ dài xâu. Mỗi ký tự được đẩy vào và lấy ra nhiều nhất một lần, nên chương trình chạy trong $O(n)$ thời gian và dùng $O(n)$ bộ nhớ. Đừng quên kiểm tra stack rỗng ở cuối.',
    },
    {
      title: 'Tính giá trị biểu thức hậu tố',
      source: `// Input: dòng 1 là n (số token), dòng 2 gồm n token: số nguyên hoặc + - *
// Output: giá trị biểu thức (giả sử biểu thức hợp lệ)
#include <bits/stdc++.h>
using namespace std;

long long st[200005];
int top = 0;

int main() {
    int n;
    cin >> n;
    for (int i = 0; i < n; i++) {
        string t;
        cin >> t;
        if (t == "+" || t == "-" || t == "*") {
            long long b = st[top--];   // lấy ra trước: số bên phải
            long long a = st[top--];
            long long r;
            if (t == "+") r = a + b;
            else if (t == "-") r = a - b;
            else r = a * b;
            st[++top] = r;
        } else {
            st[++top] = stoll(t);      // số: đẩy vào stack
        }
    }
    cout << st[top] << "\\n";
    return 0;
}
`,
      explain:
        'Mỗi token xử lý trong $O(1)$, nên tổng cộng $O(n)$. Chú ý thứ tự: số lấy ra đầu tiên là $b$, số bên phải, nên phép trừ phải tính $a - b$.',
    },
  ],
};

export default content;
