import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'loop-patterns',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: 'Phần lớn đề THCS dùng lại vài **khuôn mẫu vòng lặp** quen thuộc. Ví dụ bài tính tổng các chữ số của `n` chỉ là khuôn tách chữ số ghép với khuôn cộng dồn. Nắm chắc các khuôn dưới đây thì em viết code nhanh hơn và ít sai hơn.',
        },
        {
          type: 'list',
          items: [
            '**Tổng, tích**: biến bắt đầu bằng 0 (tổng) hoặc 1 (tích), mỗi lần lặp cộng hoặc nhân thêm một số.',
            '**Đếm**: khởi tạo `cnt = 0`, gặp phần tử thỏa điều kiện thì `cnt++`.',
            '**Max, min**: lấy phần tử đầu tiên làm mốc, gặp số lớn hơn (nhỏ hơn) thì cập nhật.',
            '**Tách chữ số**: `n % 10` là chữ số cuối, `n /= 10` bỏ chữ số cuối, lặp đến khi `n` bằng 0.',
            '**Đổi sang hệ cơ số `b`**: lặp lấy `n % b` rồi `n /= b`. Đọc các số dư theo thứ tự ngược, từ dưới lên, là được kết quả.',
            '**In hình**: vòng ngoài chạy theo dòng, vòng trong in các ký tự trên dòng đó.',
          ],
        },
      ],
    },
    {
      heading: 'Cú pháp và ví dụ',
      blocks: [
        {
          type: 'p',
          text: 'Bảng dưới đổi 13 sang hệ 2: mỗi bước lấy chữ số `n % 2` rồi chia `n` cho 2.',
        },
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
          text: 'Đọc các số dư từ dưới lên, ta được 13 viết ở hệ 2 là `1101`. Hệ 16 làm giống hệt, chỉ khác là số dư từ 10 đến 15 được viết bằng chữ `A` đến `F`. Ví dụ 255 viết ở hệ 16 là `FF`.',
        },
        {
          type: 'list',
          items: [
            'Kiểm tra số nguyên tố: thử chia `n` cho từng `i` từ 2 trở đi, chừng nào còn `i * i <= n`. Gặp một `i` chia hết `n` thì `n` không nguyên tố. Nhớ rằng `n` nhỏ hơn 2 thì không phải số nguyên tố.',
            'In tam giác cao 3: dòng thứ `i` in `i` dấu `*`, được ba dòng `*`, `**`, `***`.',
            'Tính tổng lớn: cộng $10^5$ số, mỗi số tới $10^9$, thì tổng có thể tới $10^{14}$, vượt xa giới hạn của `int` (khoảng $2{,}1 \\cdot 10^9$). Phải khai báo `long long sum = 0;`.',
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
          text: 'Biến tổng kiểu `int` khi tràn sẽ ra số âm vô lý mà chương trình không báo lỗi. Biến tích phải bắt đầu bằng 1, không phải 0. Khởi tạo biến max bằng 0 sẽ sai khi mọi số đều âm, nên lấy phần tử đầu tiên làm mốc.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo',
          text: 'Tách chữ số bằng `while (n > 0)` sẽ bỏ sót trường hợp `n` bằng 0, vốn có một chữ số 0. Xét riêng trường hợp này hoặc dùng `do-while`. Khi đổi cơ số, gom các số dư vào một xâu rồi đảo ngược bằng `reverse`.',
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
        'Duyệt dãy một lần có **độ phức tạp** $O(n)$, nghĩa là số bước tỉ lệ với $n$: $n$ gấp đôi thì thời gian chạy cũng khoảng gấp đôi. Tách chữ số và đổi cơ số chỉ lặp cỡ số chữ số của $x$ lần, ký hiệu $O(\\log x)$; bài Độ phức tạp sẽ học kỹ cách ước lượng này. Input ba dòng `5`, `3 -1 4 8 -6`, `10` cho Output hai dòng `8 8 -6 3` và `1 1010 A`. Cần nhớ: tổng dùng `long long`, max và min khởi tạo bằng phần tử đầu tiên.',
    },
  ],
};

export default content;
