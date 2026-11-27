import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'big-numbers',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Kiểu `long long` chỉ chứa được số có khoảng 19 chữ số. Đề cho số có 100 hay 1000 chữ số thì phải tự cài các phép tính. Cách đơn giản nhất là lưu số dưới dạng **xâu** (`string`) và tính giống cách tính tay ở tiểu học. Ta đặt hai số thẳng hàng, tính từ phải sang trái và có nhớ.',
        },
        {
          type: 'p',
          text: 'Ví dụ tính $987 + 45$, đặt hai số thẳng hàng theo hàng đơn vị:',
        },
        {
          type: 'steps',
          items: [
            'Hàng đơn vị: $7 + 5 = 12$, viết 2 nhớ 1.',
            'Hàng chục: $8 + 4 + 1 = 13$, viết 3 nhớ 1.',
            'Hàng trăm: $9 + 0 + 1 = 10$, viết 0 nhớ 1.',
            'Còn nhớ 1 nên viết thêm 1 ở đầu, được kết quả 1032.',
          ],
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
            [
              'So sánh $a$ và $b$',
              'Xâu dài hơn thì số lớn hơn; cùng độ dài thì so sánh hai xâu trực tiếp bằng `a < b`',
              '—',
            ],
            [
              'Cộng $a + b$',
              'Từ phải sang trái, $s$ là tổng hai chữ số cùng hàng và số nhớ; viết chữ số hàng đơn vị của $s$, nhớ phần nguyên của $s/10$',
              'Số nhớ 0 hoặc 1',
            ],
            [
              'Trừ $a - b$ với $a \\ge b$',
              'Từ phải sang trái, $s$ là chữ số của $a$ trừ chữ số của $b$ và số mượn; nếu $s < 0$ thì cộng thêm 10 và mượn 1',
              'Số mượn 0 hoặc 1',
            ],
            [
              'Nhân với số nhỏ $k$',
              'Từ phải sang trái, $s$ là chữ số đang xét nhân $k$ rồi cộng số nhớ; viết chữ số hàng đơn vị của $s$, nhớ phần nguyên của $s/10$',
              'Số nhớ có thể lớn hơn 9',
            ],
            [
              'Nhân hai số lớn',
              'Đảo ngược chữ số, cộng dồn `c[i + j] += a[i] * b[j]`, rồi xử lý nhớ',
              'Mảng `c`',
            ],
            [
              'Chia cho số nhỏ $k$',
              'Từ trái sang phải, ghép chữ số $d$ vào sau số dư $r$ được $10r + d$; viết thương khi chia số này cho $k$, giữ lại số dư',
              '$r$ cuối cùng là số dư',
            ],
          ],
        },
        {
          type: 'p',
          text: 'Ví dụ chia 1234 cho 7, đi từ chữ số đầu tiên:',
        },
        {
          type: 'steps',
          items: [
            'Hạ 1 được 1: viết 0, dư 1.',
            'Hạ 2, ghép với dư 1 được 12: viết 1, dư 5.',
            'Hạ 3, ghép với dư 5 được 53: viết 7, dư 4.',
            'Hạ 4, ghép với dư 4 được 44: viết 6, dư 2.',
          ],
        },
        {
          type: 'p',
          text: 'Thương ghi được là `0176`, bỏ số 0 ở đầu còn 176, số dư là 2. Thử lại: $176 \\cdot 7 + 2 = 1234$.',
        },
        {
          type: 'p',
          text: 'Sau phép trừ, nhân, chia luôn xóa các số 0 ở đầu, nhưng giữ lại ít nhất một chữ số để kết quả bằng 0 vẫn in ra `0`.',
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
          text: 'Đảo ngược xâu trước khi cộng, trừ, nhân để chữ số hàng đơn vị nằm ở vị trí 0, code sẽ gọn hơn. Muốn tính $a - b$ khi chưa biết số nào lớn hơn thì so sánh trước. Nếu $a < b$, tính $b - a$ rồi thêm dấu trừ.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên chữ số nhớ cuối cùng, ví dụ khi tính $999 + 1$. Quên xóa số 0 ở đầu sau phép trừ, khiến $1000 - 999$ ra `0001`. Khi nhân với số nhỏ $k$, tích của một chữ số với $k$ cộng số nhớ phải nằm trong `long long`. Nhân hai số lớn kiểu này tốn $O(n m)$, với $n$, $m$ là số chữ số của hai số.',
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
      explain:
        'Cộng, trừ và chia cho số nhỏ đều tốn $O(n)$; nhân hai số lớn tốn $O(n m)$, với $n$, $m$ là số chữ số của hai số. Chương trình giả sử đầu vào không có số 0 thừa ở đầu, để phép so sánh theo độ dài cho kết quả đúng.',
    },
  ],
};

export default content;
