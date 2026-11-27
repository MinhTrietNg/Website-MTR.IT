import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'online-judge',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: '**Trang chấm bài** (online judge) như VNOJ (oj.vnoi.info) hay LQDOJ (lqdoj.edu.vn) là một giám khảo tự động. Nó chạy code của em với nhiều bộ test bí mật, rồi so output của em với đáp án. Mỗi test là một bộ dữ liệu vào kèm đáp án đúng. Giám khảo chỉ so kết quả, không đọc lời giải thích.',
        },
        {
          type: 'steps',
          items: [
            'Đăng ký tài khoản (tên đăng nhập, email, mật khẩu) và xác nhận qua email.',
            'Mở một bài và đọc kỹ đề: mục Input, mục Output, giới hạn và các ví dụ.',
            'Viết code, chạy thử trên máy với ví dụ trong đề, so sánh từng ký tự.',
            'Bấm nút Nộp bài, chọn ngôn ngữ C++17 (hoặc mới hơn), dán code rồi gửi.',
            'Xem kết quả từng test. Nếu chưa AC thì sửa theo bảng ở mục dưới.',
          ],
        },
        {
          type: 'p',
          text: 'Trong kỳ thi học sinh giỏi, chương trình thường đọc dữ liệu từ file chứ không nhập từ bàn phím. Ví dụ bài `TONG` đọc `TONG.INP` và ghi `TONG.OUT`. Chỉ cần thêm hai dòng `freopen` ở đầu `main`, phần `cin`, `cout` giữ nguyên.',
        },
      ],
    },
    {
      heading: 'Cú pháp và ví dụ',
      blocks: [
        {
          type: 'p',
          text: 'Code đọc ghi file dùng hai từ mới:',
        },
        {
          type: 'list',
          items: [
            '**stdin** (standard input, đầu vào chuẩn) là nơi `cin` lấy dữ liệu, bình thường là bàn phím.',
            '**stdout** (standard output, đầu ra chuẩn) là nơi `cout` in kết quả, bình thường là màn hình.',
          ],
        },
        {
          type: 'table',
          headers: ['Cú pháp', 'Ý nghĩa'],
          rows: [
            ['`freopen("TONG.INP", "r", stdin);`', 'Từ giờ `cin` đọc từ file `TONG.INP` (`"r"` là read, đọc)'],
            ['`freopen("TONG.OUT", "w", stdout);`', 'Từ giờ `cout` ghi vào file `TONG.OUT` (`"w"` là write, ghi)'],
          ],
        },
        {
          type: 'callout',
          tone: 'info',
          title: 'Những dòng lạ trong code mẫu',
          text: '`#include <bits/stdc++.h>` gồm sẵn mọi thư viện chuẩn, nên không phải nhớ từng tên như `iostream`, `iomanip`. Hai dòng `ios::sync_with_stdio(false);` và `cin.tie(nullptr);` giúp `cin`, `cout` chạy nhanh hơn; tạm thời cứ chép nguyên, bài Nhập xuất nhanh sẽ giải thích. Lệnh `fopen` thử mở một file, nên `if (fopen(...))` nghĩa là chỉ làm khi có file này. Để nộp bài $A + B$ lên trang chấm, chỉ cần bản đơn giản đầu tiên trong tab Code mẫu.',
        },
        {
          type: 'p',
          text: 'Sau khi nộp, trang chấm báo kết quả của từng test bằng một trong các mã sau:',
        },
        {
          type: 'table',
          headers: ['Kết quả', 'Nghĩa là', 'Việc cần làm'],
          rows: [
            ['**AC** (Accepted)', 'Đúng test này', 'Không cần sửa'],
            ['**WA** (Wrong Answer)', 'Chạy xong nhưng in sai', 'Kiểm tra định dạng in, tràn số, trường hợp đặc biệt như $n = 1$ hay số âm'],
            ['**TLE** (Time Limit Exceeded)', 'Chạy quá thời gian cho phép', 'Cần thuật toán nhanh hơn, hoặc nhập xuất nhanh'],
            ['**RE** (Runtime Error)', 'Chương trình bị dừng đột ngột', 'Truy cập mảng ngoài phạm vi, chia cho 0, đệ quy quá sâu'],
            ['**CE** (Compilation Error)', 'Không biên dịch được', 'Chọn sai ngôn ngữ, thiếu `#include`, code lỗi cú pháp'],
            ['**MLE** (Memory Limit Exceeded)', 'Dùng quá bộ nhớ cho phép', 'Giảm kích thước mảng, bỏ dữ liệu không cần lưu'],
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
          title: 'In thừa là sai',
          text: 'Không in lời nhắc như `"Nhap a: "` hay `"Ket qua la "` khi đề không yêu cầu, vì giám khảo coi đó là output sai (WA). Output phải đúng thứ tự, đúng dấu cách, đúng xuống dòng như ví dụ. Trang chấm đọc từ bàn phím, nên nộp code còn `freopen` thì chương trình không tìm thấy file và bị sai. Ngược lại, đi thi mà quên `freopen` hoặc viết sai tên file thì bị 0 điểm cả bài.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Một code dùng được cả hai nơi',
          text: 'Đặt hai dòng `freopen` bên trong một lệnh `if`: `if (fopen("TONG.INP", "r")) { freopen(...); freopen(...); }`. Có file thì chương trình đọc file, không có thì đọc bàn phím. Tên file chép đúng từ đề, kể cả chữ hoa.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Bài A + B: bản đơn giản để nộp lên trang chấm',
      source: `// Input: hai số nguyên a b trên một dòng (mỗi số không quá 10^18 / 2 về độ lớn)
// Output: một số duy nhất là a + b
#include <iostream>
using namespace std;

int main() {
    long long a, b;        // long long để a + b không bị tràn
    cin >> a >> b;         // đọc từ bàn phím
    cout << a + b << "\\n"; // chỉ in đúng kết quả, không in lời nhắc
    return 0;
}
`,
      explain:
        'Code chỉ dùng `cin`, `cout` đã học ở bài trước, đủ để nộp bài $A + B$ lên VNOJ. Ví dụ chạy: Input `3 5` cho Output `8`; Input `-10 4` cho Output `-6`. Trước khi nộp, tự chạy thử các ví dụ này và so từng ký tự.',
    },
    {
      title: 'Bài A + B đầy đủ theo quy chế thi',
      source: `// Bài TONG. Input (TONG.INP hoặc bàn phím): hai số nguyên a b (mỗi số không quá 10^18 / 2 về độ lớn)
// Output (TONG.OUT hoặc màn hình): một số duy nhất là a + b
#include <bits/stdc++.h>   // gồm sẵn mọi thư viện chuẩn (iostream, iomanip, cmath...)
using namespace std;

int main() {
    // Hai dòng dưới giúp cin/cout chạy nhanh hơn.
    // Tạm chép nguyên, sẽ học ở bài Nhập xuất nhanh.
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    // fopen thử mở file TONG.INP: có file thì đọc/ghi file (khi thi),
    // không có thì vẫn dùng bàn phím và màn hình.
    // stdin = nơi cin đọc vào, stdout = nơi cout in ra.
    if (fopen("TONG.INP", "r")) {
        freopen("TONG.INP", "r", stdin);
        freopen("TONG.OUT", "w", stdout);
    }

    long long a, b;      // long long để a + b không bị tràn
    cin >> a >> b;
    cout << a + b << "\\n"; // chỉ in đúng kết quả, không in lời nhắc
    return 0;
}
`,
      explain:
        'Chương trình không có vòng lặp, mỗi lệnh chạy đúng một lần. Ví dụ chạy: file `TONG.INP` chứa `3 5` thì file `TONG.OUT` nhận `8`; không có file thì gõ `3 5` từ bàn phím, màn hình in `8`. Nhờ mẫu `if (fopen(...))`, một file code dùng được ở cả hai nơi: khi thi thì đọc file `.INP`, khi nộp lên trang chấm thì đọc bàn phím. Nếu quy chế yêu cầu, chỉ cần giữ hai dòng `freopen` và bỏ lệnh `if` bao ngoài.',
    },
  ],
};

export default content;
