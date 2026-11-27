import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'big-numbers',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '`long long` chỉ chứa được số khoảng 19 chữ số. Đề cho số có 100 hay 1000 chữ số thì phải tự làm phép tính. Cách đơn giản nhất: lưu số dưới dạng **xâu** (`string`) và làm **giống hệt cách tính tay** ở tiểu học: đặt thẳng hàng, tính từ phải sang trái, có nhớ.',
        },
        {
          type: 'p',
          text: 'Ví dụ `987 + 45`: hàng đơn vị `7 + 5 = 12`, viết 2 nhớ 1; hàng chục `8 + 4 + 1 = 13`, viết 3 nhớ 1; hàng trăm `9 + 0 + 1 = 10`, viết 0 nhớ 1; cuối cùng viết thêm 1. Kết quả `1032`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'table',
          headers: ['Phép tính', 'Cách làm', 'Biến phụ'],
          rows: [
            ['So sánh `a`, `b`', 'Xâu dài hơn thì lớn hơn; cùng độ dài thì so xâu trực tiếp `a < b`', '—'],
            ['Cộng `a + b`', 'Từ phải sang trái, `s = da + db + nhớ`, viết `s % 10`, nhớ `s / 10`', 'nhớ 0 hoặc 1'],
            ['Trừ `a - b` (`a >= b`)', 'Từ phải sang trái, `s = da - db - mượn`; nếu `s < 0` thì `s += 10`, mượn 1', 'mượn 0 hoặc 1'],
            ['Nhân với số nhỏ `k`', 'Từ phải sang trái, `s = d · k + nhớ`', 'nhớ có thể lớn hơn 9'],
            ['Nhân hai số lớn', '`c[i + j] += a[i] · b[j]` (chữ số đảo ngược), rồi xử lý nhớ', 'mảng `c`'],
            ['Chia cho số nhỏ `k`', 'Từ **trái sang phải**: `r = r · 10 + d`, viết `r / k`, giữ `r % k`', '`r` cuối cùng là số dư'],
          ],
        },
        {
          type: 'steps',
          items: [
            'Chia `1234` cho `7`: `r = 1` → viết 0, dư 1; `r = 12` → viết 1, dư 5; `r = 53` → viết 7, dư 4; `r = 44` → viết 6, dư 2.',
            'Kết quả `0176`, bỏ số 0 đầu được `176`, số dư `2`. Thử lại: `176 · 7 + 2 = 1234`.',
            'Sau trừ, nhân, chia luôn **xóa các số 0 ở đầu**, nhưng giữ lại ít nhất một chữ số (kết quả `0`).',
          ],
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo cài đặt',
          text: 'Đảo ngược xâu trước khi cộng, trừ, nhân để chữ số hàng đơn vị nằm ở vị trí 0, code gọn hơn. Muốn tính `a - b` khi chưa biết số nào lớn: so sánh trước, nếu `a < b` thì tính `b - a` rồi thêm dấu trừ.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên chữ số nhớ cuối cùng (`999 + 1`). Quên xóa số 0 đầu sau phép trừ (`1000 - 999` ra `0001`). Nhân với số nhỏ thì `d · k + nhớ` phải nằm trong `long long`. Nhân hai số lớn kiểu này tốn `O(n · m)`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Cộng, trừ, nhân, chia số lớn lưu bằng xâu',
      source: `// Input: hai số nguyên không âm lớn A B (dạng xâu) và số nhỏ k (1 <= k <= 10^9)
// Output: A + B, A - B, A * B, A / k, A % k (mỗi kết quả một dòng)
#include <bits/stdc++.h>
using namespace std;

string trimZero(string s) {           // xóa số 0 ở đầu
    int i = 0;
    while (i + 1 < (int)s.size() && s[i] == '0') i++;
    return s.substr(i);
}
bool lessThan(const string& a, const string& b) {
    if (a.size() != b.size()) return a.size() < b.size();
    return a < b;
}
string add(string a, string b) {
    reverse(a.begin(), a.end()); reverse(b.begin(), b.end());
    string c; int carry = 0;
    for (size_t i = 0; i < max(a.size(), b.size()) || carry; i++) {
        int s = carry;
        if (i < a.size()) s += a[i] - '0';
        if (i < b.size()) s += b[i] - '0';
        c += char('0' + s % 10); carry = s / 10;
    }
    reverse(c.begin(), c.end()); return c;
}
string sub(string a, string b) {      // yêu cầu a >= b
    reverse(a.begin(), a.end()); reverse(b.begin(), b.end());
    string c; int borrow = 0;
    for (size_t i = 0; i < a.size(); i++) {
        int s = (a[i] - '0') - borrow - (i < b.size() ? b[i] - '0' : 0);
        borrow = (s < 0);
        if (s < 0) s += 10;           // mượn 1 từ hàng trên
        c += char('0' + s);
    }
    reverse(c.begin(), c.end()); return trimZero(c);
}
string mul(const string& a, const string& b) {
    int n = a.size(), m = b.size();
    vector<long long> c(n + m, 0);
    for (int i = 0; i < n; i++)       // c[i+j] ứng với hàng 10^(i+j)
        for (int j = 0; j < m; j++)
            c[i + j] += (a[n - 1 - i] - '0') * (b[m - 1 - j] - '0');
    string r;
    for (int i = 0; i < n + m; i++) {
        if (i + 1 < n + m) c[i + 1] += c[i] / 10;
        r += char('0' + c[i] % 10);
    }
    reverse(r.begin(), r.end()); return trimZero(r);
}
string divSmall(const string& a, long long k, long long& rem) {
    string q; rem = 0;
    for (char ch : a) {               // chia từ trái sang phải
        rem = rem * 10 + (ch - '0');
        q += char('0' + rem / k);
        rem %= k;
    }
    return trimZero(q);
}

int main() {
    string a, b; long long k;
    cin >> a >> b >> k;
    cout << add(a, b) << "\\n";
    if (lessThan(a, b)) cout << "-" << sub(b, a) << "\\n";
    else cout << sub(a, b) << "\\n";
    cout << mul(a, b) << "\\n";
    long long rem;
    string q = divSmall(a, k, rem);
    cout << q << "\\n" << rem << "\\n";
    return 0;
}
`,
      explain: 'Cộng, trừ, chia cho số nhỏ đều `O(n)`; nhân hai số lớn `O(n · m)`. Chương trình giả sử input không có số 0 thừa ở đầu, để phép so sánh theo độ dài đúng.',
    },
  ],
};

export default content;
