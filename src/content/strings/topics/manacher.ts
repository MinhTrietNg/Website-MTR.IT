import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'manacher',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Xâu đối xứng (palindrome) đọc xuôi hay ngược đều như nhau, ví dụ `"aba"`, `"abba"`. Mỗi xâu con đối xứng có một **tâm**, là một ký tự (độ dài lẻ) hoặc khe giữa hai ký tự (độ dài chẵn). Bài toán đặt ra: với mọi tâm, tìm bán kính đối xứng lớn nhất. Từ đó suy ra xâu con đối xứng dài nhất và số xâu con đối xứng.',
        },
        {
          type: 'p',
          text: 'Để khỏi xét riêng chẵn và lẻ, ta chèn `\'#\'` vào giữa các ký tự và ở hai đầu, ví dụ `"aa"` thành `"#a#a#"`. Khi đó mọi tâm đều là một ký tự của xâu mới $t$. Gọi $d[i]$ là số lớn nhất sao cho $t[i-k] = t[i+k]$ với mọi $k < d[i]$.',
        },
        {
          type: 'p',
          text: 'Ví dụ với $t$ là `"#a#a#"`, mảng $d$ là $1, 2, 3, 2, 1$. Tại $i = 2$, đúng khe giữa hai chữ `\'a\'`, ta có $d[2] = 3$, ứng với xâu `"aa"`.',
        },
        {
          type: 'p',
          text: 'Manacher dùng tính đối xứng như soi gương. Nếu $i$ nằm trong một xâu đối xứng lớn $[l, r]$ đã biết, thì phần quanh $i$ là ảnh qua gương của phần quanh điểm $j = l + r - i$. Ta lấy sẵn $d[j]$, chặn trong $[l, r]$, rồi chỉ mở rộng thêm phần chưa biết.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Dựng $t$ dài $2n + 1$, với $t[2i]$ là `\'#\'` và $t[2i + 1] = s[i]$. Đoạn $[l, r]$ là xâu đối xứng có đầu mút phải xa nhất, ban đầu $l = 0$, $r = -1$.',
            'Với mỗi $i$, nếu $i > r$ thì `k = 1`, ngược lại `k = min(d[l + r - i], r - i + 1)`.',
            'Trong khi $i - k \\ge 0$, $i + k < 2n + 1$ và $t[i - k] = t[i + k]$, tăng $k$ thêm 1. Sau đó gán `d[i] = k`.',
            'Nếu $i + k - 1 > r$ thì cập nhật `l = i - k + 1`, `r = i + k - 1`.',
            'Xâu đối xứng dài nhất có tâm $i$ dài $d[i] - 1$ ký tự của $s$, bắt đầu ở vị trí $(i - d[i] + 1)/2$. Số xâu con đối xứng có tâm $i$ là $\\lfloor d[i]/2 \\rfloor$, với $\\lfloor x \\rfloor$ là phần nguyên của $x$. Cộng lại cho mọi $i$ được tổng số xâu con đối xứng.',
          ],
        },
        {
          type: 'table',
          headers: ['Cách làm', 'Ý tưởng', 'Độ phức tạp'],
          rows: [
            ['Vét mọi tâm', 'Mở rộng từng tâm tới khi gặp ký tự sai', '$O(n^2)$'],
            ['Hash', 'Hash xâu xuôi và xâu đảo; tại mỗi tâm, chặt nhị phân bán kính', '$O(n \\log n)$, có rủi ro đụng độ'],
            ['Manacher', 'Mượn kết quả qua tâm gương, chỉ mở rộng phần mới', '$O(n)$, luôn chính xác'],
          ],
        },
        {
          type: 'p',
          text: 'Trong bảng, $\\log n$ thỏa $2^{\\log n} = n$, nên chỉ khoảng 20 khi $n = 10^6$.',
        },
        {
          type: 'p',
          text: 'Manacher chạy trong $O(n)$ vì mỗi lần vòng `while` tăng $k$ mà vượt qua $r$ thì $r$ cũng tăng theo. Phần nằm trong $[l, r]$ đã được lấy sẵn từ $d[j]$, không so lại. Biên $r$ chỉ tăng, tối đa tới $2n$.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo',
          text: 'Cách chèn `\'#\'` cho ra một mảng $d$ duy nhất, không phải viết hai bản chẵn và lẻ. Số xâu con đối xứng có thể tới $n(n+1)/2$, nên phải cộng vào biến `long long`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên chặn bằng `min(d[l + r - i], r - i + 1)` thì bán kính lấy được có thể vượt ra ngoài $[l, r]$, nơi chưa chắc còn đối xứng. Khi đổi chỉ số giữa $t$ và $s$, thử tay với `"a"` và `"aa"` trước khi nộp.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Manacher: xâu con đối xứng dài nhất và số xâu con đối xứng',
      source: `// Input: một xâu s (không chứa ký tự '#', không có dấu cách)
// Output: dòng 1 độ dài và xâu con đối xứng dài nhất, dòng 2 số xâu con đối xứng
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string s;
    cin >> s;
    int n = s.size();
    // t = #s0#s1#...#s(n-1)#, mọi tâm đều là một ký tự của t
    string t(2 * n + 1, '#');
    for (int i = 0; i < n; i++) t[2 * i + 1] = s[i];
    int m = t.size();

    vector<int> d(m, 0);
    int l = 0, r = -1; // xâu đối xứng [l, r] có r xa nhất
    for (int i = 0; i < m; i++) {
        int k = (i > r) ? 1 : min(d[l + r - i], r - i + 1); // mượn qua tâm gương
        while (i - k >= 0 && i + k < m && t[i - k] == t[i + k]) k++;
        d[i] = k;
        if (i + k - 1 > r) {
            l = i - k + 1;
            r = i + k - 1;
        }
    }

    int bestLen = 0, bestStart = 0;
    long long total = 0;
    for (int i = 0; i < m; i++) {
        int len = d[i] - 1; // độ dài trong xâu gốc s
        if (len > bestLen) {
            bestLen = len;
            bestStart = (i - d[i] + 1) / 2;
        }
        total += d[i] / 2; // số xâu đối xứng có tâm i
    }
    cout << bestLen << " " << s.substr(bestStart, bestLen) << "\\n";
    cout << total << "\\n";
    return 0;
}
`,
      explain:
        'Biên phải $r$ chỉ tăng nên thuật toán chạy trong $O(n)$, bộ nhớ $O(n)$. Tổng số xâu con đối xứng có thể tới cỡ $n^2/2$, nên dùng `long long`.',
    },
  ],
};

export default content;
