import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'fast-io',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: 'Khi đề cho tới vài trăm nghìn hay một triệu số, riêng việc **đọc dữ liệu** bằng `cin` đã có thể tốn gần hết thời gian cho phép. Thuật toán đúng mà vẫn bị TLE.',
        },
        {
          type: 'p',
          text: 'Lý do: mặc định `cin`/`cout` phải "đi đều bước" với `scanf`/`printf` của C, và `cin` còn nhắc `cout` xả hết chữ ra màn hình trước mỗi lần đọc. Giống một người thu ngân cứ tính xong một món lại chạy ra báo sổ. Hai dòng lệnh dưới đây bảo họ: "cứ tính hết rồi báo một lần".',
        },
        {
          type: 'p',
          text: 'Thử thật: đọc 1 triệu số trên một máy Windows với g++ `-O2`, cách mặc định mất khoảng **1–2 giây**, sau khi thêm hai dòng chỉ còn khoảng **0,1–0,25 giây**. Con số cụ thể thay đổi theo máy, nhưng chênh lệch nhiều lần là chuyện thường gặp.',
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
            ["`'\\n'`", 'Xuống dòng bình thường', 'Nhanh, dùng mặc định'],
            ['`endl`', 'Xuống dòng **và** xả bộ đệm ngay lập tức', 'In 1e6 dòng bằng `endl` rất chậm'],
          ],
        },
        {
          type: 'steps',
          items: [
            'Mở đầu `main` bằng hai dòng `ios::sync_with_stdio(false);` và `cin.tie(nullptr);`.',
            "Đọc ghi chỉ bằng `cin` và `cout`; xuống dòng bằng `'\\n'`.",
            'Nếu thi có file `.INP/.OUT` thì gọi `freopen` trước, rồi mới tới hai dòng trên.',
            'Muốn tự đo: dùng chương trình thứ hai bên dưới. Chạy một lần với `TAO_FILE = true` để tạo dữ liệu, sau đó đặt `TAO_FILE = false` và chạy với `FAST = false` rồi `FAST = true` để so thời gian.',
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
          title: 'Không trộn hai kiểu đọc ghi',
          text: 'Sau khi tắt đồng bộ, **không** dùng lẫn `cin` với `scanf`, hay `cout` với `printf`. Dữ liệu có thể bị đọc sai chỗ hoặc in ra sai thứ tự. Đã chọn `cin`/`cout` thì dùng nó cho cả bài.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Thói quen endl',
          text: "In nhiều dòng bằng `endl` là nguyên nhân TLE rất hay gặp. Đổi sang `'\\n'`; chương trình vẫn tự in hết khi kết thúc.",
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẫu nên thuộc',
          text: 'Chép sẵn hai dòng nhập xuất nhanh vào mọi bài nộp. Chúng không làm sai bài nào dùng `cin`/`cout` thuần, nên không có lý do bỏ qua.',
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
        'Độ phức tạp `O(n)`. Hai dòng đầu `main` và việc dùng `\'\\n\'` thay `endl` là đủ để đọc ghi cỡ 1e6 số trong thời gian cho phép.',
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
        'Chỉ đo phần đọc, `O(n)` với `n = 1e6`. Tổng cùng một giá trị ở cả hai lần chạy chứng tỏ đọc đúng; chỉ thời gian khác nhau.',
    },
  ],
};

export default content;
