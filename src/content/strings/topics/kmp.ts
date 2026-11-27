import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'kmp',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Hàm tiền tố** của xâu `s` là mảng `pi`, trong đó `pi[i]` là độ dài lớn nhất của một xâu vừa là **tiền tố**, vừa là **hậu tố** của `s[0..i]`, và không được là cả đoạn `s[0..i]`.',
        },
        {
          type: 'p',
          text: 'Ví dụ `s = "abacaba"` có `pi = 0 0 1 0 1 2 3`. Ở vị trí cuối, đoạn `"abacaba"` có `"aba"` vừa ở đầu vừa ở cuối nên `pi[6] = 3`.',
        },
        {
          type: 'p',
          text: 'Ý tưởng KMP: khi đang khớp được `k` ký tự mà gặp ký tự sai, ta không quay lại từ đầu. Phần đã khớp có tiền tố trùng hậu tố dài `pi[k-1]`, nên nhảy ngay về độ dài đó và thử tiếp. Giống như đọc thuộc bài, quên ở giữa thì quay về đoạn lặp lại gần nhất chứ không đọc lại từ dòng đầu.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Gán `pi[0] = 0`. Với `i` từ `1`: đặt `k = pi[i-1]`.',
            'Trong khi `k > 0` và `s[i] != s[k]`: lùi `k = pi[k-1]`.',
            'Nếu `s[i] == s[k]` thì tăng `k`. Gán `pi[i] = k`.',
            '**Tìm mẫu**: tính `pi` của `P + "#" + T` (ký tự `#` không có trong hai xâu). Mỗi vị trí có `pi[i] = m` là một lần xuất hiện, bắt đầu tại `i - 2m` trong `T` (đánh số từ 0). Tổng `O(n + m)`.',
          ],
        },
        {
          type: 'table',
          headers: ['i', 's[i]', 'k ban đầu', 'Lùi k', 'pi[i]'],
          rows: [
            ['1', 'b', '0', '—', '0'],
            ['2', 'a', '0', '—', '1'],
            ['3', 'c', '1', '`s[3] != s[1]` nên `k = pi[0] = 0`', '0'],
            ['4', 'a', '0', '—', '1'],
            ['5', 'b', '1', '—', '2'],
            ['6', 'a', '2', '—', '3'],
          ],
        },
        {
          type: 'list',
          items: [
            '**Chu kỳ nhỏ nhất**: với xâu dài `m`, đặt `p = m - pi[m-1]`. Nếu `m % p == 0` thì xâu là khối `s[0..p-1]` lặp lại `m / p` lần; ngược lại không có khối ngắn hơn lặp đều thành xâu.',
            '**Đếm số lần xuất hiện của mỗi tiền tố**: đặt `ans[pi[i]]++` với mọi `i`, rồi đi `i` từ `m - 1` xuống `1` cộng `ans[pi[i-1]] += ans[i]`, cuối cùng cộng thêm `1` cho mỗi tiền tố (chính nó).',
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
          text: 'Mỗi bước `k` chỉ tăng tối đa `1`, còn mỗi lần lùi làm `k` giảm ít nhất `1`. Tổng số lần lùi không vượt tổng số lần tăng, nên vòng `while` chạy tổng cộng `O(n)` lần.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Lùi phải là `k = pi[k-1]`, không phải `k = pi[k]` hay `k--`. Ký tự ngăn cách khi nối `P + "#" + T` phải **không xuất hiện** trong cả hai xâu, nếu không `pi` có thể vượt `m` và cho kết quả sai.',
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
        'Tính `pi` trên xâu nối dài `n + m + 1` nên tổng `O(n + m)`. Khối lặp ngắn nhất là `m - pi[m-1]` khi nó chia hết `m`.',
    },
  ],
};

export default content;
