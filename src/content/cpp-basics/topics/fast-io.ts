import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'fast-io',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: 'Khi đề cho tới vài trăm nghìn hay một triệu số, riêng việc đọc dữ liệu bằng `cin` đã có thể tốn gần hết thời gian cho phép. Thuật toán đúng mà vẫn bị TLE (quá thời gian).',
        },
        {
          type: 'p',
          text: 'Có hai lý do khiến `cin` và `cout` chậm:',
        },
        {
          type: 'list',
          items: [
            'Mặc định, `cin` và `cout` được đồng bộ với `scanf` và `printf` của ngôn ngữ C, nên mỗi lần đọc ghi tốn thêm công.',
            'Trước mỗi lần đọc, `cin` bắt `cout` xả hết chữ đang chờ ra màn hình.',
          ],
        },
        {
          type: 'p',
          text: 'Hai dòng lệnh ở phần dưới tắt cả hai việc này.',
        },
        {
          type: 'p',
          text: 'Đo thử khi đọc 1 triệu số trên một máy Windows, biên dịch bằng `g++ -O2`: cách mặc định mất khoảng 1 đến 2 giây. Sau khi thêm hai dòng, thời gian chỉ còn khoảng 0,1 đến 0,25 giây. Con số cụ thể thay đổi theo máy, nhưng chênh lệch nhiều lần là chuyện thường gặp.',
        },
      ],
    },
    {
      heading: 'Cú pháp và ví dụ',
      blocks: [
        {
          type: 'table',
          headers: ['Cách viết', 'Ý nghĩa', 'Ghi chú'],
          rows: [
            ['`ios::sync_with_stdio(false);`', 'Tắt đồng bộ giữa `cin`/`cout` và `scanf`/`printf`', 'Viết ở đầu `main`, trước mọi lệnh đọc ghi'],
            ['`cin.tie(nullptr);`', '`cin` không bắt `cout` xả ra trước mỗi lần đọc', 'Viết ngay sau dòng trên'],
            ["`'\\n'`", 'Xuống dòng bình thường', 'Nhanh, nên dùng mặc định'],
            ['`endl`', 'Xuống dòng và xả bộ đệm ngay lập tức', 'In $10^6$ dòng bằng `endl` chậm hơn nhiều'],
          ],
        },
        {
          type: 'steps',
          items: [
            'Mở đầu `main` bằng hai dòng `ios::sync_with_stdio(false);` và `cin.tie(nullptr);`.',
            "Đọc ghi chỉ bằng `cin` và `cout`; xuống dòng bằng `'\\n'`.",
            'Nếu kỳ thi đọc ghi bằng file `.INP` và `.OUT` thì gọi `freopen` trước, sau đó mới viết hai dòng trên. `freopen` nối `stdin` và `stdout` sang file kể từ lúc nó chạy, nên lệnh đọc ghi nào đứng trước nó vẫn đọc từ bàn phím và in ra màn hình. Khi chấm, chương trình sẽ chờ nhập mãi hoặc file `.OUT` thiếu dữ liệu.',
            'Muốn tự đo thì dùng chương trình thứ hai ở phần Code mẫu. Chạy một lần với `TAO_FILE = true` để tạo dữ liệu. Sau đó đặt `TAO_FILE = false`, chạy với `FAST = false` rồi `FAST = true` để so thời gian.',
          ],
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẫu nên thuộc',
          text: 'Chép sẵn hai dòng nhập xuất nhanh vào mọi bài nộp. Hai dòng này không làm sai bài nào chỉ dùng `cin` và `cout`, nên không có lý do bỏ qua.',
        },
      ],
    },
    {
      heading: 'Lỗi hay gặp',
      blocks: [
        {
          type: 'callout',
          tone: 'warn',
          title: 'Không trộn hai kiểu đọc ghi',
          text: 'Sau khi tắt đồng bộ, không được dùng lẫn `cin` với `scanf`, hay `cout` với `printf`. Dữ liệu có thể bị đọc sai chỗ hoặc in ra sai thứ tự. Đã chọn `cin` và `cout` thì dùng cho cả bài.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Thói quen endl',
          text: "In nhiều dòng bằng `endl` là nguyên nhân TLE hay gặp. Đổi sang `'\\n'`; chương trình vẫn tự in hết khi kết thúc.",
        },
      ],
    },
  ],
  code: [
    {
      title: 'Khuôn mẫu nhập xuất nhanh: in tổng tiền tố',
      source: `// Input: n, sau đó n số nguyên a[1..n] (|a[i]| <= 1e9)
// Output: n dòng, dòng i là a[1] + a[2] + ... + a[i]
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);  // tắt đồng bộ với scanf/printf
    cin.tie(nullptr);             // cin không bắt cout xả trước mỗi lần đọc

    int n;
    cin >> n;
    long long s = 0;              // tổng có thể vượt int
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        s += x;
        cout << s << '\\n';        // dùng '\\n', không dùng endl
    }
    return 0;
}
`,
      explain:
        'Độ phức tạp là $O(n)$, tức thời gian tỉ lệ với số lượng số $n$ cần đọc. Hai dòng đầu `main` cùng với việc dùng `\'\\n\'` thay cho `endl` là đủ để đọc ghi cỡ $10^6$ số trong thời gian cho phép.',
    },
    {
      title: 'Thí nghiệm: đo thời gian đọc 1 triệu số',
      source: `// Lần 1: đặt TAO_FILE = true rồi chạy để tạo file so.txt gồm 1e6 số.
// Các lần sau: TAO_FILE = false, chạy với FAST = false rồi FAST = true để so sánh.
#include <bits/stdc++.h>
using namespace std;

const bool TAO_FILE = false;
const bool FAST = true;
const int n = 1000000;

int main() {
    if (TAO_FILE) {
        ofstream out("so.txt");
        mt19937 rng(2024);
        for (int i = 0; i < n; i++) out << (int)(rng() % 1000000000) << ' ';
        cout << "Da tao so.txt" << '\\n';
        return 0;
    }
    if (!freopen("so.txt", "r", stdin)) {  // freopen trước, tắt đồng bộ sau
        cout << "Khong mo duoc so.txt" << '\\n';
        return 1;
    }
    if (FAST) {
        ios::sync_with_stdio(false);
        cin.tie(nullptr);
    }

    auto batDau = chrono::steady_clock::now();
    long long tong = 0;
    for (int i = 0; i < n; i++) {
        int x;
        cin >> x;
        tong += x;
    }
    auto ketThuc = chrono::steady_clock::now();
    long long ms = chrono::duration_cast<chrono::milliseconds>(ketThuc - batDau).count();

    cout << "FAST = " << FAST << '\\n';
    cout << "Tong = " << tong << '\\n';
    cout << "Thoi gian doc: " << ms << " ms" << '\\n';
    return 0;
}
`,
      explain:
        'Chương trình chỉ đo phần đọc, tốn $O(n)$ với $n = 10^6$. Tổng ở hai lần chạy bằng nhau chứng tỏ đọc đúng; chỉ có thời gian là khác nhau.',
    },
  ],
};

export default content;
