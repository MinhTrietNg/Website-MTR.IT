import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'string-problems',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: 'Bài xâu trong đề thi THCS thường lặp lại vài dạng quen thuộc. Mỗi dạng chỉ cần **một vòng lặp đi qua từng ký tự** và vài biến phụ. Hãy hình dung em cầm bút chỉ vào từng chữ, từ trái sang phải, vừa đi vừa ghi chép.',
        },
        {
          type: 'p',
          text: 'Ví dụ: chuẩn hóa họ tên `"  nGuYEn   van   aN "` thành `"Nguyen Van An"`; nén xâu `"aaabb"` thành `"a3b2"`; kiểm tra `"abba"` là xâu đối xứng vì đọc xuôi hay ngược đều như nhau.',
        },
      ],
    },
    {
      heading: 'Cú pháp và ví dụ',
      blocks: [
        {
          type: 'table',
          headers: ['Dạng bài', 'Cách làm', 'Ví dụ'],
          rows: [
            ['Tách từ', 'Dùng `stringstream ss(s);` rồi `while (ss >> w)`: dấu cách thừa tự bị bỏ', '`"  ab   cd "` cho 2 từ `ab`, `cd`'],
            ['Chuẩn hóa họ tên', 'Tách từ; mỗi từ: chữ đầu `toupper`, các chữ sau `tolower`; nối lại bằng một dấu cách', '`"nGuYEn  van"` thành `"Nguyen Van"`'],
            ['Tách số trong xâu', 'Gom các chữ số liền nhau: `x = x * 10 + (c - \'0\')`; gặp ký tự khác chữ số thì chốt số', '`"a12b3"` cho 12 và 3'],
            ['Đếm tần suất', 'Mảng `cnt[256]`, mỗi ký tự `c` làm `cnt[(unsigned char)c]++`', '`"abaa"`: a 3 lần, b 1 lần'],
            ['Xâu đối xứng', 'So `s[i]` với `s[n - 1 - i]` cho `i` từ 0 đến `n/2 - 1`', '`"abba"` đúng, `"abca"` sai'],
            ['Nén xâu', 'Đi qua xâu, đếm độ dài đoạn ký tự giống nhau liên tiếp', '`"aaabb"` thành `"a3b2"`'],
            ['Đếm số lần xuất hiện mẫu p', 'Thử mọi vị trí `i`, so `s.substr(i, m) == p`; độ phức tạp `O(n*m)`', 'p = `"aba"` trong `"ababa"`: 2 lần'],
          ],
        },
        {
          type: 'steps',
          items: [
            'Nén xâu: đặt `i = 0`.',
            'Cho `j` chạy từ `i` sang phải khi `s[j] == s[i]`.',
            'Ghi ký tự `s[i]` và số lượng `j - i` vào kết quả.',
            'Gán `i = j` và lặp lại đến hết xâu.',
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
          text: 'Đọc họ tên phải dùng `getline`, không dùng `cin >>`. Khi tách số, nhớ **chốt số cuối cùng** sau vòng lặp nếu xâu kết thúc bằng chữ số. Số tách ra có thể rất dài: dùng `long long` hoặc giữ nguyên dạng xâu. Đếm mẫu thì các lần xuất hiện có thể **chồng lên nhau** (`"aba"` trong `"ababa"` là 2 lần).',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo',
          text: 'Đọc kỹ đề nén xâu: có đề yêu cầu bỏ số 1 (`"ab"` giữ nguyên), có đề ghi cả 1 (`"a1b1"`). Kiểm tra đối xứng nhanh: `string r(s.rbegin(), s.rend()); if (r == s) ...`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Chuẩn hóa họ tên, nén xâu, đối xứng, đếm mẫu',
      source: `// Input: dòng 1 là họ tên (có dấu cách thừa), dòng 2 là xâu t, dòng 3 là mẫu p
// Output: họ tên chuẩn, tần suất ký tự của t, t nén, t có đối xứng không, số lần p xuất hiện trong t
#include <bits/stdc++.h>
using namespace std;

int main() {
    string name, t, p;
    getline(cin, name);
    getline(cin, t);
    getline(cin, p);

    // 1) Chuẩn hóa họ tên: stringstream tự bỏ dấu cách thừa
    stringstream ss(name);
    string w, res;
    while (ss >> w) {
        for (char &c : w) c = tolower(c);
        w[0] = toupper(w[0]);
        if (!res.empty()) res += ' ';
        res += w;
    }
    cout << res << "\\n";

    // 2) Đếm tần suất từng ký tự của t
    int cnt[256] = {0};
    for (char c : t) cnt[(unsigned char)c]++;
    for (int c = 0; c < 256; c++)
        if (cnt[c] > 0) cout << (char)c << " " << cnt[c] << "\\n";

    // 3) Nén xâu: gom đoạn ký tự giống nhau liên tiếp
    string z;
    int n = t.size();
    for (int i = 0; i < n; ) {
        int j = i;
        while (j < n && t[j] == t[i]) j++;
        z += t[i];
        z += to_string(j - i);
        i = j;
    }
    cout << z << "\\n";

    // 4) Kiểm tra đối xứng
    bool ok = true;
    for (int i = 0; i < n / 2; i++)
        if (t[i] != t[n - 1 - i]) ok = false;
    cout << (ok ? "YES" : "NO") << "\\n";

    // 5) Đếm số lần p xuất hiện trong t (thử mọi vị trí, O(n*m))
    int m = p.size(), dem = 0;
    for (int i = 0; i + m <= n; i++)
        if (t.substr(i, m) == p) dem++;
    cout << dem << "\\n";
    return 0;
}
`,
      explain:
        'Chuẩn hóa, đếm tần suất, nén và kiểm tra đối xứng đều đi qua xâu một lần, `O(n)`; đếm mẫu trực tiếp là `O(n*m)`. Biến `w` khác rỗng nên `w[0]` luôn an toàn vì `ss >> w` chỉ trả về từ có ít nhất một ký tự.',
    },
  ],
};

export default content;
