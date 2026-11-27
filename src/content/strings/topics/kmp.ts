import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'kmp',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Hàm tiền tố** của xâu $s$ là mảng $\\pi$, trong code là mảng `pi`. Giá trị $\\pi[i]$ là độ dài lớn nhất của một xâu vừa là tiền tố, vừa là hậu tố của $s[0..i]$, và không được là cả đoạn $s[0..i]$.',
        },
        {
          type: 'p',
          text: 'Ví dụ xâu `"abacaba"` có $\\pi$ lần lượt là $0, 0, 1, 0, 1, 2, 3$. Ở vị trí cuối, cả xâu có `"aba"` vừa ở đầu vừa ở cuối, nên $\\pi[6] = 3$.',
        },
        {
          type: 'p',
          text: 'Khi đang khớp được $k$ ký tự mà gặp ký tự sai, KMP không quay lại từ đầu. Phần đã khớp có tiền tố trùng hậu tố dài $\\pi[k-1]$, nên ta nhảy ngay về độ dài đó và thử tiếp. Nhờ vậy ta không so lại các ký tự đã biết là khớp.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Gán $\\pi[0] = 0$. Với mỗi $i \\ge 1$, bắt đầu bằng `k = pi[i - 1]`.',
            'Trong khi $k > 0$ và $s[i] \\ne s[k]$, lùi `k = pi[k - 1]`.',
            'Nếu $s[i] = s[k]$ thì tăng $k$ thêm 1. Khi đó $\\pi[i] = k$.',
            'Tìm mẫu $P$ dài $m$ trong văn bản $T$ dài $n$: tính $\\pi$ của xâu nối `P + "#" + T`, với ký tự `\'#\'` không có trong hai xâu. Mỗi vị trí có $\\pi[i] = m$ là một lần xuất hiện, bắt đầu tại vị trí $i - 2m$ trong $T$ (đánh số từ 0). Tổng thời gian $O(n + m)$.',
          ],
        },
        {
          type: 'table',
          headers: ['$i$', '$s[i]$', '$k$ ban đầu', '$\\pi[i]$'],
          rows: [
            ['1', '`b`', '0', '0'],
            ['2', '`a`', '0', '1'],
            ['3', '`c`', '1', '0'],
            ['4', '`a`', '0', '1'],
            ['5', '`b`', '1', '2'],
            ['6', '`a`', '2', '3'],
          ],
        },
        {
          type: 'p',
          text: 'Chỉ dòng $i = 3$ phải lùi: $s[3] \\ne s[1]$ nên $k = \\pi[0] = 0$, rồi $s[3] \\ne s[0]$ nên $\\pi[3] = 0$.',
        },
        {
          type: 'list',
          items: [
            '**Chu kỳ nhỏ nhất**: với xâu dài $m$, đặt $p = m - \\pi[m-1]$. Nếu $p \\mid m$, tức $m$ chia hết cho $p$, thì xâu là khối $s[0..p-1]$ lặp lại $m/p$ lần. Ngược lại, không có khối ngắn hơn lặp đều thành xâu.',
            '**Đếm số lần xuất hiện của mỗi tiền tố**: với mọi $i$, chạy `ans[pi[i]]++`. Sau đó cho $i$ đi từ $m - 1$ xuống 1 và cộng `ans[pi[i - 1]] += ans[i]`. Cuối cùng cộng thêm 1 cho mỗi tiền tố, ứng với chính nó.',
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
          title: 'Vì sao O(n)?',
          text: 'Mỗi bước, $k$ tăng tối đa 1, còn mỗi lần lùi làm $k$ giảm ít nhất 1. Tổng số lần lùi không vượt tổng số lần tăng, nên với xâu dài $L$, vòng `while` chạy tổng cộng $O(L)$ lần.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Lùi phải là `k = pi[k - 1]`, không phải `k = pi[k]` hay `k--`. Ký tự ngăn cách khi nối `P + "#" + T` phải không xuất hiện trong cả hai xâu. Nếu không, $\\pi[i]$ có thể vượt $m$ và cho kết quả sai.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Tìm mọi lần xuất hiện và chu kỳ nhỏ nhất bằng hàm tiền tố',
      source: `// Input: dòng 1 là xâu T, dòng 2 là xâu P (không chứa ký tự '#')
// Output: số lần xuất hiện, các vị trí bắt đầu (từ 1), và độ dài khối lặp ngắn nhất của P
#include <bits/stdc++.h>
using namespace std;

vector<int> prefixFunction(const string &s) {
    int n = s.size();
    vector<int> pi(n, 0);
    for (int i = 1; i < n; i++) {
        int k = pi[i - 1];
        while (k > 0 && s[i] != s[k]) k = pi[k - 1]; // lùi về tiền tố-hậu tố ngắn hơn
        if (s[i] == s[k]) k++;
        pi[i] = k;
    }
    return pi;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string T, P;
    cin >> T >> P;
    int m = P.size();
    string s = P + "#" + T;
    vector<int> pi = prefixFunction(s);

    vector<int> pos;
    for (int i = m + 1; i < (int)s.size(); i++) {
        if (pi[i] == m) pos.push_back(i - 2 * m + 1); // vị trí bắt đầu, đánh số từ 1
    }
    cout << pos.size() << "\\n";
    for (size_t i = 0; i < pos.size(); i++) cout << pos[i] << " \\n"[i + 1 == pos.size()];

    vector<int> piP = prefixFunction(P);
    int p = m - piP[m - 1];
    cout << (m % p == 0 ? p : m) << "\\n";
    return 0;
}
`,
      explain:
        'Hàm tiền tố được tính trên xâu nối dài $n + m + 1$, nên tổng thời gian là $O(n + m)$. Khối lặp ngắn nhất dài $m - \\pi[m-1]$ khi số này chia hết $m$.',
    },
  ],
};

export default content;
