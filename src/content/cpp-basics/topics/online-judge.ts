import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'online-judge',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: '**Trang chấm bài** (online judge) như VNOJ (oj.vnoi.info) hay LQDOJ (lqdoj.edu.vn) là một giám khảo tự động. Nó chạy code của em với nhiều bộ test bí mật (mỗi **test** là một bộ dữ liệu vào kèm đáp án đúng), rồi so output của em với đáp án. Giám khảo này rất khó tính: chỉ so kết quả, không đọc lời giải thích.',
        },
        {
          type: 'steps',
          items: [
            'Đăng ký tài khoản (tên đăng nhập, email, mật khẩu) và xác nhận qua email.',
            'Mở một bài, đọc kỹ đề, mục **Input**, **Output**, giới hạn và các ví dụ.',
            'Viết code, chạy thử trên máy với ví dụ trong đề, so sánh từng ký tự.',
            'Bấm **Nộp bài**, chọn ngôn ngữ C++17 (hoặc mới hơn), dán code và gửi.',
            'Xem kết quả từng test, nếu chưa AC thì sửa theo bảng bên dưới.',
          ],
        },
        {
          type: 'p',
          text: 'Trong kỳ thi HSG, thường **không** nhập từ bàn phím mà đọc từ file. Ví dụ bài `TONG` đọc `TONG.INP` và ghi `TONG.OUT`. Chỉ cần thêm hai dòng `freopen` ở đầu `main`, phần `cin`/`cout` giữ nguyên.',
        },
      ],
    },
    {
      heading: 'Cú pháp và ví dụ',
      blocks: [
        {
          type: 'p',
          text: 'Hai từ mới: **stdin** (standard input, "đầu vào chuẩn") là nơi `cin` lấy dữ liệu, bình thường là bàn phím. **stdout** (standard output, "đầu ra chuẩn") là nơi `cout` in kết quả, bình thường là màn hình. **Test** là một bộ dữ liệu vào cùng đáp án đúng mà giám khảo dùng để chấm.',
        },
        {
          type: 'callout',
          tone: 'info',
          title: 'Những dòng lạ trong code mẫu',
          text: '`#include <bits/stdc++.h>` gồm sẵn mọi thư viện chuẩn, nên không phải nhớ từng tên như `iostream`, `iomanip`. Hai dòng `ios::sync_with_stdio(false);` và `cin.tie(nullptr);` giúp `cin`/`cout` chạy nhanh hơn: **tạm chép nguyên, sẽ học ở bài Nhập xuất nhanh**. `fopen` thử mở một file; `if (fopen(...))` nghĩa là "nếu có file này". Để nộp bài A+B lên trang chấm, chỉ cần bản đơn giản đầu tiên trong tab Code.',
        },
        {
          type: 'table',
          headers: ['Cú pháp', 'Ý nghĩa'],
          rows: [
            ['`freopen("TONG.INP", "r", stdin);`', 'Từ giờ `cin` đọc từ file `TONG.INP` ("r" = read, đọc)'],
            ['`freopen("TONG.OUT", "w", stdout);`', 'Từ giờ `cout` ghi vào file `TONG.OUT` ("w" = write, ghi)'],
          ],
        },
        {
          type: 'table',
          headers: ['Kết quả', 'Nghĩa là', 'Việc cần làm'],
          rows: [
            ['**AC** (Accepted)', 'Đúng test này', 'Chúc mừng!'],
            ['**WA** (Wrong Answer)', 'Chạy xong nhưng in sai', 'Kiểm tra định dạng in, tràn số, trường hợp đặc biệt (n = 1, số âm...)'],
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
          text: 'Không in lời nhắc như `"Nhap a: "` hay `"Ket qua la "` khi đề không yêu cầu: giám khảo coi đó là output sai (WA). Đúng thứ tự, đúng dấu cách, đúng xuống dòng như ví dụ. Nộp lên trang chấm đọc bàn phím mà vẫn để `freopen` thì chương trình không tìm thấy file và bị sai; đi thi mà quên `freopen` hoặc viết sai tên file thì bị **0 điểm** cả bài.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Một code dùng được cả hai nơi',
          text: 'Viết `if (fopen("TONG.INP", "r")) { freopen(...); freopen(...); }`: có file thì đọc file, không có thì đọc bàn phím. Tên file chép đúng từ đề, kể cả chữ hoa.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Bài A+B: bản đơn giản để nộp lên trang chấm',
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
        'Chỉ dùng `cin`, `cout` đã học ở bài trước, đủ để nộp bài A+B lên VNOJ. Ví dụ chạy: Input `3 5` cho Output `8`; Input `-10 4` cho Output `-6`. Hãy tự chạy thử với các ví dụ này và so từng ký tự trước khi nộp.',
    },
    {
      title: 'Bài A+B đầy đủ theo quy chế thi',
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
        'Chương trình chạy mỗi lệnh một lần nên xong ngay. Ví dụ chạy: file `TONG.INP` chứa `3 5` thì sau khi chạy file `TONG.OUT` chứa `8`; không có file thì gõ `3 5` từ bàn phím, màn hình in `8`. Mẫu `if (fopen(...))` giúp cùng một file code chạy được khi thi (có file .INP) và khi nộp lên trang chấm (đọc bàn phím); nếu quy chế yêu cầu thì chỉ cần giữ hai dòng `freopen`.',
    },
  ],
};

export default content;
