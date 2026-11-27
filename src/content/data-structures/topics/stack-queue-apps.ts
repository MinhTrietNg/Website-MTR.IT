import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'stack-queue-apps',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Ngăn xếp (stack)** giống một chồng đĩa: đĩa đặt lên sau cùng sẽ được lấy ra trước. Quy tắc này gọi là **LIFO** (vào sau, ra trước). Đẩy 1, 2, 3 vào rồi lấy ra, ta được 3, 2, 1.',
        },
        {
          type: 'p',
          text: '**Hàng đợi (queue)** giống hàng người mua vé: ai đến trước được phục vụ trước. Quy tắc này gọi là **FIFO** (vào trước, ra trước). Đẩy 1, 2, 3 vào rồi lấy ra, ta được 1, 2, 3.',
        },
        {
          type: 'p',
          text: 'Cả hai đều cài được bằng một mảng. Stack chỉ cần biến `top` chỉ đỉnh. Queue cần hai biến: `l` chỉ người đứng đầu, `r` chỉ chỗ trống cuối hàng. Mọi thao tác đều tốn `O(1)`.',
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
            ['Thêm x', '`st[++top] = x`', '`q[r++] = x`'],
            ['Xem phần tử sẽ lấy', '`st[top]`', '`q[l]`'],
            ['Lấy ra', '`top--`', '`l++`'],
            ['Kiểm tra rỗng', '`top == 0`', '`l == r`'],
          ],
        },
        {
          type: 'steps',
          items: [
            '**Kiểm tra dãy ngoặc đúng.** Duyệt từng kí tự. Gặp ngoặc mở thì đẩy vào stack.',
            'Gặp ngoặc đóng: nếu stack rỗng hoặc đỉnh không phải ngoặc mở cùng loại thì dãy **sai**. Nếu khớp thì lấy đỉnh ra.',
            'Duyệt xong mà stack còn ngoặc thì dãy sai, rỗng thì dãy đúng. Ví dụ `([)]` sai vì gặp `)` khi đỉnh là `[`.',
            '**Tính biểu thức hậu tố** (toán tử đứng sau hai số). Gặp số thì đẩy vào stack. Gặp toán tử thì lấy ra `b` trước, `a` sau, tính `a op b` rồi đẩy kết quả vào.',
            'Hết biểu thức, số còn lại duy nhất trong stack là đáp án.',
          ],
        },
        {
          type: 'table',
          headers: ['Đọc', 'Việc làm', 'Stack sau bước'],
          rows: [
            ['`8`', 'đẩy 8', '8'],
            ['`3`', 'đẩy 3', '8 3'],
            ['`-`', 'b = 3, a = 8, đẩy 8 - 3 = 5', '5'],
            ['`2`', 'đẩy 2', '5 2'],
            ['`*`', 'b = 2, a = 5, đẩy 10', '10'],
          ],
        },
        {
          type: 'p',
          text: '**Mô phỏng xử lý theo lượt** dùng queue: mỗi việc ở đầu hàng được làm tối đa `t` đơn vị thời gian. Nếu chưa xong thì quay lại cuối hàng với thời gian còn lại. Queue giữ đúng thứ tự công bằng giữa các việc.',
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
          text: 'Cài stack, queue bằng mảng tĩnh vừa nhanh vừa dễ gỡ lỗi. Với queue mô phỏng nhiều lượt, cấp mảng đủ lớn cho **tổng số lần đẩy**, hoặc dùng `queue` của STL.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Luôn kiểm tra stack rỗng trước khi lấy ra. Với phép `-` và `/` trong hậu tố, phần tử lấy ra **đầu tiên** là số bên phải. Kết quả trung gian có thể vượt `int`, hãy dùng `long long`.',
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
        'Mỗi kí tự được đẩy và lấy ra nhiều nhất một lần nên độ phức tạp `O(n)` thời gian và bộ nhớ. Đừng quên kiểm tra stack rỗng ở cuối.',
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
        'Mỗi token xử lý `O(1)` nên tổng `O(n)`. Chú ý thứ tự `a op b` với `b` là số lấy ra đầu tiên.',
    },
  ],
};

export default content;
