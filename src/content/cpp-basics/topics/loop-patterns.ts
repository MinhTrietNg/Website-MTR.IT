import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'loop-patterns',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: 'Phần lớn đề THCS dùng lại vài **khuôn mẫu vòng lặp** quen thuộc. Giống như nấu ăn: biết vài món cơ bản (luộc, rán, xào) thì món mới nào cũng ghép được từ chúng. Học thuộc các khuôn dưới đây, em sẽ viết nhanh và ít sai.',
        },
        {
          type: 'list',
          items: [
            '**Tổng / tích:** biến bắt đầu bằng 0 (tổng) hoặc 1 (tích), mỗi lần lặp cộng hoặc nhân thêm.',
            '**Đếm:** biến `cnt = 0`, gặp phần tử thỏa điều kiện thì `cnt++`.',
            '**Max / min:** lấy phần tử đầu tiên làm mốc, gặp số lớn hơn (nhỏ hơn) thì cập nhật.',
            '**Tách chữ số:** `n % 10` là chữ số cuối, `n /= 10` bỏ chữ số cuối, lặp đến khi `n = 0`.',
            '**Đổi hệ cơ số b:** lặp lấy `n % b` rồi `n /= b`; các số dư đọc **ngược từ dưới lên** là kết quả.',
            '**In hình:** vòng ngoài chạy theo dòng, vòng trong in ký tự trên dòng đó.',
          ],
        },
      ],
    },
    {
      heading: 'Cú pháp và ví dụ',
      blocks: [
        {
          type: 'table',
          headers: ['Bước', '`n % 2` (chữ số nhị phân)', '`n` sau khi chia 2'],
          rows: [
            ['Đầu', '—', '13'],
            ['1', '1', '6'],
            ['2', '0', '3'],
            ['3', '1', '1'],
            ['4', '1', '0 (dừng)'],
          ],
        },
        {
          type: 'p',
          text: 'Đọc các số dư từ dưới lên: 13 = `1101` ở hệ 2. Hệ 16 làm giống hệt, chỉ khác số dư từ 10 đến 15 được viết thành chữ `A` đến `F`. Ví dụ 255 = `FF`.',
        },
        {
          type: 'steps',
          items: [
            'Kiểm tra số nguyên tố: thử chia `n` cho mọi `i` từ 2 khi `i * i <= n`; chia hết thì không nguyên tố. Nhớ `n < 2` không phải số nguyên tố.',
            'In tam giác cao 3: dòng `i` in `i` dấu `*`, ta được `*`, `**`, `***`.',
            'Cộng 100 000 số, mỗi số đến 1 000 000 000: tổng có thể tới 10^14, **vượt xa** giới hạn `int` (khoảng 2,1 x 10^9). Phải khai báo `long long sum = 0;`.',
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
          title: 'Tràn số và khởi tạo sai',
          text: 'Biến tổng kiểu `int` bị tràn sẽ cho ra số âm vô lý mà không báo lỗi. Biến tích phải bắt đầu bằng 1, không phải 0. Khởi tạo max bằng 0 là sai khi mọi số đều âm: hãy lấy phần tử đầu tiên làm mốc.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo',
          text: 'Tách chữ số bằng `while (n > 0)` sẽ bỏ sót trường hợp `n = 0` (có 1 chữ số 0); hãy xét riêng hoặc dùng `do-while`. Khi đổi cơ số, gom các số dư vào một xâu rồi đảo ngược bằng `reverse`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Tổng, max, min, đếm chẵn và đổi cơ số',
      source: `// Input: dòng 1 là n (1 <= n <= 1e5); dòng 2 là n số nguyên |a_i| <= 1e9;
//        dòng 3 là số nguyên x (0 <= x <= 1e18)
#include <bits/stdc++.h>
using namespace std;

// Đổi x sang hệ cơ số b (2 <= b <= 16)
string toBase(long long x, int b) {
    const string D = "0123456789ABCDEF";
    if (x == 0) return "0";
    string s = "";
    while (x > 0) {
        s += D[x % b];       // số dư là chữ số cuối ở hệ b
        x /= b;
    }
    reverse(s.begin(), s.end()); // đọc số dư từ dưới lên
    return s;
}

int main() {
    // Hai dòng giúp cin/cout chạy nhanh hơn: tạm chép nguyên, sẽ học ở bài Nhập xuất nhanh
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    long long sum = 0;       // 1e5 số * 1e9 = 1e14, int sẽ tràn
    long long mx = 0, mn = 0;
    int evenCnt = 0;
    for (int i = 0; i < n; i++) {
        long long a;
        cin >> a;
        sum += a;
        if (i == 0) mx = mn = a;   // phần tử đầu làm mốc
        mx = max(mx, a);
        mn = min(mn, a);
        if (a % 2 == 0) evenCnt++; // số âm chẵn cũng có a % 2 == 0
    }
    long long x;
    cin >> x;
    int digitSum = 0;
    long long t = x;
    do {
        digitSum += t % 10;  // lấy chữ số cuối
        t /= 10;             // bỏ chữ số cuối
    } while (t > 0);

    cout << sum << " " << mx << " " << mn << " " << evenCnt << "\\n";
    cout << digitSum << " " << toBase(x, 2) << " " << toBase(x, 16) << "\\n";
    return 0;
}
`,
      explain:
        '**Độ phức tạp** là cách ước lượng số bước chương trình phải làm khi dữ liệu lớn dần. Viết `O(n)` nghĩa là số bước tỉ lệ với `n` (n gấp đôi thì thời gian chạy cũng khoảng gấp đôi); `O(log x)` nghĩa là số bước chỉ bằng khoảng số chữ số của `x`; bài Độ phức tạp ở chuyên đề Thuật toán cơ bản sẽ học kỹ. Ở đây duyệt dãy một lần nên `O(n)`; tách chữ số và đổi cơ số mất `O(log x)`. Ví dụ chạy: Input ba dòng `5`, `3 -1 4 8 -6`, `10` cho Output hai dòng `8 8 -6 3` và `1 1010 A`. Điểm mấu chốt: tổng dùng `long long`, max/min khởi tạo bằng phần tử đầu tiên.',
    },
  ],
};

export default content;
