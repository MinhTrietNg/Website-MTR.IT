import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'z-function',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Với xâu $s$ dài $n$, **hàm Z** gán cho mỗi vị trí $i$ một số $z[i]$. Số này là độ dài của đoạn dài nhất bắt đầu tại $i$ và trùng với tiền tố của $s$. Quy ước $z[0] = 0$; có sách lấy $z[0] = n$.',
        },
        {
          type: 'p',
          text: 'Ví dụ xâu `"aabxaab"` có $z$ lần lượt là $0, 1, 0, 0, 3, 1, 0$. Tại $i = 4$, đoạn `"aab"` trùng ba ký tự đầu `"aab"` rồi hết xâu, nên $z[4] = 3$.',
        },
        {
          type: 'p',
          text: 'Để tính nhanh, ta giữ **cửa sổ** $[l, r)$, là đoạn khớp tiền tố có đầu mút phải xa nhất đã tìm được, tức $s[l..r-1] = s[0..r-l-1]$. Nếu $i$ nằm trong cửa sổ thì $s[i..r-1] = s[i-l..r-l-1]$. Do đó có thể mượn sẵn $z[i-l]$, không cần so lại từ đầu. Chép bài từ bản nháp đã kiểm tra cũng vậy: phần đã biết đúng thì chép luôn, chỉ dò thêm phần sau.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Khởi tạo $l = r = 0$ và mọi $z[i] = 0$.',
            'Với $i$ từ 1 đến $n - 1$: nếu $i < r$ thì gán sẵn `z[i] = min(r - i, z[i - l])`.',
            'So tiếp từng ký tự: trong khi $i + z[i] < n$ và $s[z[i]] = s[i + z[i]]$ thì tăng $z[i]$ thêm 1.',
            'Nếu $i + z[i] > r$ thì dời cửa sổ: `l = i`, `r = i + z[i]`.',
            'Tìm mẫu $P$ dài $m$ trong văn bản $T$: tính $z$ của xâu nối `P + "#" + T`. Mỗi $i > m$ có $z[i] = m$ là một lần xuất hiện, bắt đầu tại vị trí $i - m - 1$ trong $T$ (đánh số từ 0).',
          ],
        },
        {
          type: 'table',
          headers: ['Tiêu chí', 'Hàm Z', 'Hàm tiền tố (KMP)'],
          rows: [
            ['Ý nghĩa ô thứ $i$', 'Khớp tiền tố, bắt đầu tại $i$', 'Tiền tố trùng hậu tố, kết thúc tại $i$'],
            ['Tìm mẫu', '$z[i] = m$ trên xâu `P#T`', '$\\pi[i] = m$ trên xâu `P#T`'],
            ['Độ phức tạp', '$O(n)$', '$O(n)$'],
            ['Đổi sang dạng kia', 'Với mỗi $i > 0$, nâng $\\pi[i + z[i] - 1]$ lên ít nhất $z[i]$. Sau đó đi từ phải sang trái và gán `pi[i] = max(pi[i], pi[i + 1] - 1)`', 'Dựng lại xâu rồi tính $z$, hoặc dùng công thức tương tự'],
          ],
        },
        {
          type: 'p',
          text: 'Vì $r$ chỉ tăng và mỗi lần so trùng ở bước 3 đều đẩy $r$ sang phải, tổng số lần so sánh là $O(n)$.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Khi nào chọn Z',
          text: 'Nên dùng hàm Z cho các câu hỏi dạng "đoạn bắt đầu tại $i$ khớp tiền tố bao xa". Ví dụ tìm những chỗ tiền tố xuất hiện, hoặc kiểm tra $s$ có chu kỳ $p$ hay không, đúng khi $p + z[p] = n$.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Phải chặn bằng `z[i] = min(r - i, z[i - l])`, không được gán thẳng `z[i] = z[i - l]`, vì phần ngoài cửa sổ chưa được kiểm tra. Ký tự `\'#\'` phải không có trong $P$ và $T$. Nếu không, $z[i]$ có thể vượt $m$.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Tìm mọi lần xuất hiện của mẫu bằng hàm Z',
      source: `// Input: dòng 1 là xâu T, dòng 2 là xâu P (không chứa ký tự '#')
// Output: số lần P xuất hiện trong T, rồi các vị trí bắt đầu (đánh số từ 1)
#include <bits/stdc++.h>
using namespace std;

vector<int> zFunction(const string &s) {
    int n = s.size();
    vector<int> z(n, 0);
    int l = 0, r = 0; // cửa sổ [l, r): s[l..r-1] trùng tiền tố
    for (int i = 1; i < n; i++) {
        if (i < r) z[i] = min(r - i, z[i - l]); // mượn kết quả đã tính
        while (i + z[i] < n && s[z[i]] == s[i + z[i]]) z[i]++;
        if (i + z[i] > r) {
            l = i;
            r = i + z[i];
        }
    }
    return z;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string T, P;
    cin >> T >> P;
    int m = P.size();
    string s = P + "#" + T;
    vector<int> z = zFunction(s);

    vector<int> pos;
    for (int i = m + 1; i < (int)s.size(); i++) {
        if (z[i] == m) pos.push_back(i - m); // = (i - m - 1) + 1, đánh số từ 1
    }
    cout << pos.size() << "\\n";
    for (size_t i = 0; i < pos.size(); i++) cout << pos[i] << " \\n"[i + 1 == pos.size()];
    return 0;
}
`,
      explain:
        'Mỗi lần so trùng đều đẩy $r$ sang phải, nên tổng thời gian là $O(n + m)$. Khi mượn giá trị trong cửa sổ, nhớ chặn bằng `z[i] = min(r - i, z[i - l])`.',
    },
  ],
};

export default content;
