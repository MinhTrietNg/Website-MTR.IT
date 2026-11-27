import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'hello-cpp',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: 'Một **chương trình** là bản hướng dẫn từng bước cho máy tính, giống như công thức nấu ăn. Ta viết bằng ngôn ngữ C++ vì người đọc được, nhưng máy tính thì không hiểu C++.',
        },
        {
          type: 'p',
          text: 'Vì vậy cần một **trình biên dịch** (compiler), ví dụ `g++`. Nó giống người phiên dịch: đọc file `.cpp` rồi dịch ra file chạy được (trên Windows là file `.exe`). Nếu code viết sai luật, nó từ chối dịch và báo **lỗi biên dịch**.',
        },
        {
          type: 'p',
          text: 'Để viết, dịch và chạy cho tiện, ta dùng một **IDE** (môi trường lập trình): Code::Blocks, Dev-C++ hoặc VS Code có cài `g++`. Chưa cài được thì có thể dùng trang biên dịch trực tuyến để tập trước.',
        },
        {
          type: 'steps',
          items: [
            'Cài IDE kèm trình biên dịch (Code::Blocks bản có chữ **mingw** đã có sẵn `g++`).',
            'Tạo file mới, lưu với đuôi `.cpp`, ví dụ `bai1.cpp`.',
            'Gõ code, rồi bấm **Build** (biên dịch). Nếu có lỗi, sửa và build lại.',
            'Bấm **Run** (chạy) để xem kết quả hiện trên cửa sổ màu đen (console).',
          ],
        },
      ],
    },
    {
      heading: 'Cú pháp và ví dụ',
      blocks: [
        {
          type: 'table',
          headers: ['Dòng code', 'Ý nghĩa', 'Ghi chú'],
          rows: [
            ['`#include <iostream>`', 'Mượn thư viện nhập/xuất để dùng `cout`', 'Luôn đặt ở đầu file'],
            ['`using namespace std;`', 'Cho phép viết `cout` thay vì `std::cout`', 'Có dấu `;` ở cuối'],
            ['`int main() { ... }`', 'Hàm chính, máy chạy từ đây', 'Mọi lệnh nằm trong cặp `{ }`'],
            ['`cout << "Xin chao";`', 'In chữ ra màn hình', 'Chữ phải nằm trong nháy kép'],
            ['`cout << 2 + 3;`', 'In kết quả phép tính: `5`', 'Không có nháy kép thì máy tính toán'],
            ['`"\\n"` hoặc `endl`', 'Xuống dòng', 'Thi đấu nên dùng `"\\n"` vì nhanh hơn'],
            ['`return 0;`', 'Báo chương trình kết thúc bình thường', 'Dòng cuối của `main`'],
            ['`// ghi chú`', 'Lời chú thích, máy bỏ qua', 'Dùng để giải thích code'],
          ],
        },
        {
          type: 'p',
          text: 'Mỗi lệnh kết thúc bằng dấu chấm phẩy `;`, giống dấu chấm cuối câu. Có thể nối nhiều thứ cần in: `cout << "Tong: " << 2 + 3 << "\\n";` in ra `Tong: 5`.',
        },
      ],
    },
    {
      heading: 'Lỗi hay gặp',
      blocks: [
        {
          type: 'table',
          headers: ['Thông báo lỗi (g++)', 'Nguyên nhân thường gặp'],
          rows: [
            ["`expected ';' before ...`", 'Quên dấu `;` ở cuối dòng **phía trên** dòng báo lỗi'],
            ["`'cot' was not declared in this scope`", 'Gõ sai tên (`cot` thay vì `cout`) hoặc quên `#include`'],
            ["`expected '}' at end of input`", 'Mở `{` mà quên đóng `}`'],
            ['`missing terminating " character`', 'Quên đóng nháy kép của chuỗi chữ'],
          ],
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Đừng hoảng khi thấy nhiều lỗi',
          text: 'Một lỗi nhỏ có thể sinh ra cả chục dòng báo lỗi. Chỉ cần đọc **lỗi đầu tiên**, xem số dòng (dạng `bai1.cpp:5:`), sửa nó rồi biên dịch lại. C++ phân biệt chữ hoa và chữ thường: `Cout` hay `Main` đều sai.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Thói quen tốt',
          text: 'Mỗi lần viết thêm vài dòng thì build và chạy thử ngay. Lỗi phát hiện sớm thì dễ tìm hơn nhiều so với viết hết rồi mới chạy.',
        },
        {
          type: 'p',
          text: '**Tự luyện ngay (không cần nộp)**: ba bài dưới đây chỉ cần `cout`, tự viết rồi chạy và so với kết quả mong đợi.',
        },
        {
          type: 'list',
          items: [
            'In tên và lớp của em trên hai dòng. Ví dụ kết quả mong đợi: dòng 1 là `Nguyen Van An`, dòng 2 là `Lop 6A` (thay bằng tên và lớp của em).',
            'In một hình tam giác bằng dấu `*` gồm 3 dòng. Kết quả mong đợi: dòng 1 là `*`, dòng 2 là `**`, dòng 3 là `***`.',
            'In kết quả của 12 + 30 bằng cách để máy tính tự tính: viết `cout << 12 + 30;` (không đặt trong nháy kép). Kết quả mong đợi: `42`.',
          ],
        },
      ],
    },
  ],
  code: [
    {
      title: 'Chương trình C++ đầu tiên',
      source: `// Bài này không có input: chương trình chỉ in ra vài dòng.
// Output: lời chào, một phép tính và một khung chữ nhỏ.
#include <iostream>
using namespace std;

int main() {
    cout << "Xin chao!\\n";             // in chữ rồi xuống dòng
    cout << "Toi dang hoc C++.\\n";

    cout << 2 + 3 << "\\n";              // không có nháy kép: máy tính ra 5
    cout << "2 + 3 = " << 2 + 3 << "\\n"; // nối chữ và số trong một lệnh

    // Vẽ một khung chữ nhật bằng ký tự
    cout << "+-----+\\n";
    cout << "| C++ |\\n";
    cout << "+-----+\\n";

    return 0;                            // kết thúc chương trình
}
`,
      explain:
        'Chương trình chạy từ trên xuống, mỗi lệnh `cout` in một phần. Ví dụ chạy: không cần Input; Output gồm 7 dòng: `Xin chao!`, `Toi dang hoc C++.`, `5`, `2 + 3 = 5`, `+-----+`, `| C++ |`, `+-----+`. Chú ý `"2 + 3"` (trong nháy kép) in ra đúng chữ, còn `2 + 3` (không nháy) in ra `5`.',
    },
  ],
};

export default content;
