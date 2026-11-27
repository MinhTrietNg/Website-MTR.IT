import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'strings-basic',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: 'Một **ký tự** (`char`) là một chữ, một chữ số hay một dấu, viết trong nháy đơn: `\'a\'`, `\'7\'`, `\' \'`. Bên trong máy, mỗi ký tự thật ra là một con số gọi là **mã ASCII**: `\'A\'` là 65, `\'a\'` là 97, `\'0\'` là 48.',
        },
        {
          type: 'p',
          text: 'Một **xâu** (`string`) giống như một đoàn tàu: mỗi toa chở một ký tự, các toa được đánh số từ 0. Xâu `"Hello"` có 5 toa: `s[0] = \'H\'`, ..., `s[4] = \'o\'`. Xâu viết trong nháy kép.',
        },
        {
          type: 'p',
          text: 'Vì ký tự là số nên ta cộng trừ được: `\'a\' - \'A\' = 32`, còn `\'7\' - \'0\' = 7` (đổi chữ số thành số).',
        },
      ],
    },
    {
      heading: 'Cú pháp và ví dụ',
      blocks: [
        {
          type: 'table',
          headers: ['Cú pháp', 'Ý nghĩa', 'Ví dụ với s = "em hoc"'],
          rows: [
            ['`cin >> s`', 'Đọc một từ, dừng ở dấu cách', 'Gõ "em hoc" thì s = "em"'],
            ['`getline(cin, s)`', 'Đọc cả dòng, kể cả dấu cách', 's = "em hoc"'],
            ['`s.size()`', 'Số ký tự', '6'],
            ['`s.substr(i, k)`', 'Lấy k ký tự bắt đầu từ vị trí i', '`s.substr(3, 3)` là "hoc"'],
            ['`s.find(t)`', 'Vị trí đầu tiên của t, không có thì trả về `string::npos`', '`s.find("hoc")` là 3'],
            ['`s.erase(i, k)`', 'Xóa k ký tự từ vị trí i', '`s.erase(0, 3)` còn "hoc"'],
            ['`s.insert(i, t)`', 'Chèn xâu t vào trước vị trí i', '`s.insert(0, "Toi ")`'],
            ['`toupper(c)`, `tolower(c)`', 'Đổi ký tự sang chữ hoa / thường', '`toupper(\'e\')` là `\'E\'`'],
            ['`stoi(t)`, `stoll(t)`', 'Xâu thành số', '`stoi("42")` là 42'],
            ['`to_string(x)`', 'Số thành xâu', '`to_string(42)` là "42"'],
          ],
        },
        {
          type: 'p',
          text: 'Phép `+` nối hai xâu: `"ab" + string("cd")` cho `"abcd"`. So sánh `s == t`, `s < t` theo thứ tự từ điển.',
        },
      ],
    },
    {
      heading: 'Lỗi hay gặp',
      blocks: [
        {
          type: 'callout',
          tone: 'warn',
          title: 'Lỗi trôi dòng',
          text: 'Sau `cin >> n`, ký tự xuống dòng vẫn còn trong bộ đệm. Gọi ngay `getline(cin, s)` sẽ đọc được **xâu rỗng**. Cách sửa: thêm `cin.ignore();` trước `getline`, hoặc dùng `getline(cin >> ws, s)` để bỏ hết khoảng trắng phía trước.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Kết quả của find',
          text: 'Khi không tìm thấy, `find` trả về `string::npos` (một số rất lớn), không phải -1. Luôn so sánh `if (s.find(t) != string::npos)`. Truy cập `s[i]` với `i >= s.size()` là lỗi, chương trình có thể chạy sai mà không báo.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo',
          text: '`s.size()` có kiểu không dấu: viết `for (int i = 0; i < (int)s.size(); i++)` để tránh lỗi khi so với số âm. `stoi` chỉ chứa được số kiểu `int`; số lớn hơn khoảng 2 tỉ thì dùng `stoll`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đọc số rồi đọc cả dòng, thử các hàm của string',
      source: `// Input: dòng 1 là số nguyên n, dòng 2 là một câu (có thể chứa dấu cách)
// Output: vài thông tin về câu và phép đổi qua lại giữa số và xâu
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    string s;
    cin.ignore();      // bỏ ký tự xuống dòng còn sót sau khi đọc n
    getline(cin, s);   // đọc cả dòng, giữ dấu cách
    if (s.empty()) return 0;

    cout << "Do dai: " << s.size() << "\\n";
    cout << "Ky tu dau: " << s[0] << " ma ASCII " << (int)s[0] << "\\n";

    string up = s;
    for (char &c : up) c = toupper(c);   // dùng & để sửa trực tiếp ký tự
    cout << "Viet hoa: " << up << "\\n";

    size_t pos = s.find("hoc");
    if (pos != string::npos) cout << "Tim thay hoc tai vi tri " << pos << "\\n";
    else cout << "Khong tim thay hoc\\n";

    cout << "3 ky tu dau: [" << s.substr(0, 3) << "]\\n";

    string t = s;
    t.erase(0, 3);        // xóa 3 ký tự đầu
    t.insert(0, "Toi ");  // chèn vào đầu xâu
    cout << "Sau erase va insert: " << t << "\\n";

    string so = to_string(n * 2);   // số -> xâu
    int lai = stoi(so) + 1;         // xâu -> số
    cout << "to_string(2n) = " << so << ", stoi + 1 = " << lai << "\\n";
    return 0;
}
`,
      explain:
        'Mỗi hàm `find`, `substr`, `erase`, `insert` tốn thời gian tỉ lệ với độ dài xâu, tức `O(n)`. Điểm cần nhớ nhất là dòng `cin.ignore()` trước `getline`.',
    },
  ],
};

export default content;
